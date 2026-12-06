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
            @Value("${ginova.groq.model:llama-3.3-70b-versatile}") String groqModel
    ) {
        this.productRepo = productRepo;
        this.groqApiKey = groqApiKey;
        this.groqModel = groqModel;
    }

    public record ChatReq(@NotBlank @Size(max = 500) String message) {}
    public record ChatRes(String reply, List<ProductSuggestion> suggestions) {}
    public record ProductSuggestion(Long id, String slug, String name, String imageUrl, String priceFormatted) {}

    @PostMapping
    public ResponseEntity<ApiResponse<ChatRes>> chat(@Valid @RequestBody ChatReq req) {
        String userMsg = req.message().trim();
        List<Product> matched = findRelevantProducts(userMsg);
        NumberFormat vnd = NumberFormat.getInstance(new Locale("vi", "VN"));

        List<ProductSuggestion> suggestions = matched.stream().limit(3)
                .map(p -> new ProductSuggestion(p.getId(), p.getSlug(), p.getName(), p.getImageUrl(), vnd.format(p.getPrice()) + "₫"))
                .toList();

        if (groqApiKey == null || groqApiKey.isBlank()) {
            return ResponseEntity.ok(ApiResponse.ok(new ChatRes(buildLocalReply(userMsg, matched, vnd), suggestions)));
        }

        try {
            StringBuilder catalogContext = new StringBuilder();
            for (Product p : matched.stream().limit(8).toList()) {
                catalogContext.append("- ").append(p.getName())
                        .append(" | Giá: ").append(vnd.format(p.getPrice())).append("₫")
                        .append(" | Kho: ").append(p.getStock())
                        .append(" | Mô tả: ").append(p.getDescription())
                        .append("\n");
            }

            Map<String, Object> body = Map.of(
                    "model", groqModel,
                    "temperature", 0.4,
                    "max_tokens", 280,
                    "messages", List.of(
                            Map.of("role", "system", "content",
                                    "Bạn là trợ lý tư vấn bán hàng chuyên nghiệp của cửa hàng công nghệ GINOVA. " +
                                    "Trả lời bằng tiếng Việt ngắn gọn (dưới 90 từ), thân thiện, chính xác dựa trên sản phẩm sau:\n" + catalogContext),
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

        return ResponseEntity.ok(ApiResponse.ok(new ChatRes(buildLocalReply(userMsg, matched, vnd), suggestions)));
    }

    private List<Product> findRelevantProducts(String query) {
        String q = query.toLowerCase();
        List<Product> all = productRepo.findByActiveTrueOrderByHotDescIdDesc();
        String[] tokens = q.split("\\s+");
        return all.stream()
                .sorted((a, b) -> Integer.compare(score(b, tokens), score(a, tokens)))
                .limit(8)
                .toList();
    }

    private int score(Product p, String[] tokens) {
        String hay = (p.getName() + " " + p.getBrand() + " " + (p.getDescription() != null ? p.getDescription() : "")).toLowerCase();
        int s = p.isHot() ? 1 : 0;
        for (String t : tokens) {
            if (t.length() >= 2 && hay.contains(t)) s += 3;
        }
        return s;
    }

    private String buildLocalReply(String msg, List<Product> matched, NumberFormat vnd) {
        String lower = msg.toLowerCase();
        if (lower.contains("bảo hành") || lower.contains("đổi trả")) {
            return "Tất cả sản phẩm tại GINOVA đều được bảo hành chính hãng 12 tháng và hỗ trợ 1 đổi 1 trong 30 ngày nếu có lỗi từ nhà sản xuất.";
        }
        if (matched.isEmpty()) {
            return "Chào bạn! Mình là trợ lý GINOVA. Bạn đang tìm điện thoại, laptop hay phụ kiện tầm giá bao nhiêu để mình gợi ý nhé?";
        }
        Product top = matched.get(0);
        return "GINOVA gợi ý cho bạn " + top.getName() + " (giá " + vnd.format(top.getPrice()) + "₫, còn " + top.getStock() + " sản phẩm). Bạn có thể xem thêm các mẫu nổi bật ngay bên dưới!";
    }
}
