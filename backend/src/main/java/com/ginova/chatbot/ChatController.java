package com.ginova.chatbot;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ginova.catalog.Product;
import com.ginova.catalog.ProductRepository;
import com.ginova.common.ApiResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.text.NumberFormat;
import java.time.Duration;
import java.util.*;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ProductRepository productRepo;
    private final ObjectMapper mapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    private final String groqApiKey;
    private final String groqModel;

    public ChatController(
            ProductRepository productRepo,
            @Value("${ginova.groq.api-key:}") String groqApiKey,
            @Value("${ginova.groq.model:openai/gpt-oss-20b}") String groqModel
    ) {
        this.productRepo = productRepo;
        this.groqApiKey = groqApiKey;
        this.groqModel = groqModel;
    }

    public record ChatReq(
            @NotBlank @Size(max = 600) String message,
            String productSlug,
            String categorySlug,
            String currentPage
    ) {}
    public record ChatRes(String reply, List<ProductSuggestion> suggestions) {}
    public record ProductSuggestion(Long id, String slug, String name, String imageUrl, String priceFormatted) {}

    @PostMapping
    public ResponseEntity<ApiResponse<ChatRes>> chat(@Valid @RequestBody ChatReq req) {
        String userMsg = req.message().trim();
        NumberFormat vnd = NumberFormat.getInstance(new Locale("vi", "VN"));

        Product focusedProduct = (req.productSlug() != null && !req.productSlug().isBlank())
                ? productRepo.findBySlugAndActiveTrue(req.productSlug().trim()).orElse(null)
                : null;

        List<Product> matched = findRelevantProducts(userMsg, req.categorySlug(), focusedProduct);
        List<ProductSuggestion> suggestions = matched.stream().limit(3)
                .map(p -> new ProductSuggestion(p.getId(), p.getSlug(), p.getName(), p.getImageUrl(), vnd.format(p.getPrice()) + "₫"))
                .toList();

        if (groqApiKey == null || groqApiKey.isBlank()) {
            return ResponseEntity.ok(ApiResponse.ok(new ChatRes(buildLocalReply(userMsg, focusedProduct, matched, vnd), suggestions)));
        }

        try {
            StringBuilder context = new StringBuilder();
            if (focusedProduct != null) {
                context.append("SẢN PHẨM KHÁCH ĐANG XEM TRỰC TIẾP:\n")
                        .append("- Tên: ").append(focusedProduct.getName())
                        .append(" | Hãng: ").append(focusedProduct.getBrand())
                        .append(" | Giá: ").append(vnd.format(focusedProduct.getPrice())).append("₫")
                        .append(" | Kho: ").append(focusedProduct.getStock()).append(" chiếc")
                        .append(" | Thông số: ").append(focusedProduct.getSpecsJson())
                        .append(" | Mô tả: ").append(focusedProduct.getDescription()).append("\n\n");
            }
            if (req.categorySlug() != null && !req.categorySlug().isBlank()) {
                context.append("NGÀNH HÀNG KHÁCH ĐANG XEM: ").append(req.categorySlug()).append("\n");
            }

            context.append("CÁC SẢN PHẨM LIÊN QUAN TẠI GINOVA:\n");
            for (Product p : matched.stream().limit(6).toList()) {
                context.append("- ").append(p.getName())
                        .append(" | Giá: ").append(vnd.format(p.getPrice())).append("₫")
                        .append(" | Kho: ").append(p.getStock())
                        .append(" | Thông số: ").append(p.getSpecsJson())
                        .append("\n");
            }

            String systemPrompt = "Bạn là GinPet — trợ lý thú cưng thông minh của cửa hàng công nghệ GINOVA. " +
                    "Hãy trả lời bằng tiếng Việt thật thân thiện, dễ hiểu, giải thích theo ngôn ngữ đời thường cho cả người không rành công nghệ hoặc người lớn tuổi cũng hiểu ngay (tránh thuật ngữ khó hiểu, ví dụ nói rõ pin trâu, màn hình to rõ, chụp ảnh đẹp, phù hợp học tập/làm việc/chơi game). " +
                    "Trả lời ngắn gọn (60-110 từ), chính xác theo dữ liệu:\n\n" + context;

            Map<String, Object> body = Map.of(
                    "model", groqModel,
                    "temperature", 0.45,
                    "max_tokens", 350,
                    "messages", List.of(
                            Map.of("role", "system", "content", systemPrompt),
                            Map.of("role", "user", "content", userMsg)
                    )
            );

            HttpRequest httpReq = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.groq.com/openai/v1/chat/completions"))
                    .header("Authorization", "Bearer " + groqApiKey)
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(15))
                    .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                    .build();

            HttpResponse<String> httpRes = httpClient.send(httpReq, HttpResponse.BodyHandlers.ofString());
            if (httpRes.statusCode() == 200) {
                JsonNode root = mapper.readTree(httpRes.body());
                String aiText = root.path("choices").get(0).path("message").path("content").asText();
                if (aiText != null && !aiText.isBlank()) {
                    return ResponseEntity.ok(ApiResponse.ok(new ChatRes(aiText.trim(), suggestions)));
                }
            }
        } catch (Exception ignored) {
        }

        return ResponseEntity.ok(ApiResponse.ok(new ChatRes(buildLocalReply(userMsg, focusedProduct, matched, vnd), suggestions)));
    }

    private List<Product> findRelevantProducts(String query, String categorySlug, Product focused) {
        String q = query.toLowerCase();
        var topPage = PageRequest.of(0, 60);
        List<Product> all = (categorySlug != null && !categorySlug.isBlank())
                ? productRepo.findByActiveTrueAndCategorySlugOrderByHotDescIdDesc(categorySlug, topPage)
                : productRepo.findByActiveTrueAndHotTrueOrderByIdDesc(topPage);
        if (all.isEmpty()) {
            all = productRepo.findByActiveTrueAndCategorySlugOrderByHotDescIdDesc("dien-thoai", topPage);
        }
        String[] tokens = q.split("\\s+");
        List<Product> sorted = new ArrayList<>(all.stream()
                .sorted((a, b) -> Integer.compare(score(b, tokens), score(a, tokens)))
                .limit(6)
                .toList());
        if (focused != null && sorted.stream().noneMatch(p -> p.getId().equals(focused.getId()))) {
            sorted.add(0, focused);
        }
        return sorted;
    }

    private int score(Product p, String[] tokens) {
        String hay = (p.getName() + " " + p.getBrand() + " " + (p.getDescription() != null ? p.getDescription() : "")).toLowerCase();
        int s = p.isHot() ? 1 : 0;
        for (String t : tokens) {
            if (t.length() >= 2 && hay.contains(t)) s += 3;
        }
        return s;
    }

    private String buildLocalReply(String msg, Product focused, List<Product> matched, NumberFormat vnd) {
        if (focused != null) {
            return "Bạn đang xem " + focused.getName() + " (giá " + vnd.format(focused.getPrice()) + "₫, còn " + focused.getStock() +
                    " chiếc). Đây là mẫu chính hãng " + focused.getBrand() + " dùng rất ổn định, bảo hành 12-24 tháng. Bạn cần mình tư vấn thêm về pin, màn hình hay cách trả góp không?";
        }
        if (msg.toLowerCase().contains("bảo hành")) {
            return "Tất cả máy tại GINOVA đều bảo hành chính hãng 12–24 tháng và đổi mới trong 30 ngày nếu lỗi nhà sản xuất.";
        }
        if (matched.isEmpty()) {
            return "Chào bạn! Mình là GinPet, trợ lý của GINOVA. Bạn đang tìm điện thoại, laptop hay phụ kiện tầm giá bao nhiêu để mình chọn mẫu dễ dùng nhất nhé?";
        }
        Product top = matched.get(0);
        return "GINOVA gợi ý mẫu " + top.getName() + " giá " + vnd.format(top.getPrice()) + "₫ (còn " + top.getStock() + " máy). Bấm vào thẻ bên dưới để xem chi tiết nhé!";
    }
}
