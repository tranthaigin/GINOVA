package com.ginova.user;

import com.ginova.common.ApiResponse;
import com.ginova.common.BusinessException;
import com.ginova.common.PiiCryptoService;
import com.ginova.feedback.CustomerFeedbackRepository;
import com.ginova.order.OrderRepository;
import com.ginova.voucher.UserVoucherRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users/me")
public class UserProfileController {

    private final UserRepository userRepo;
    private final UserAddressRepository addressRepo;
    private final OrderRepository orderRepo;
    private final UserVoucherRepository userVoucherRepo;
    private final CustomerFeedbackRepository feedbackRepo;
    private final PointTransactionRepository pointTxRepo;
    private final LoyaltyService loyaltyService;
    private final PiiCryptoService piiCrypto;
    private final PasswordEncoder passwordEncoder;

    public UserProfileController(
            UserRepository userRepo,
            UserAddressRepository addressRepo,
            OrderRepository orderRepo,
            UserVoucherRepository userVoucherRepo,
            CustomerFeedbackRepository feedbackRepo,
            PointTransactionRepository pointTxRepo,
            LoyaltyService loyaltyService,
            PiiCryptoService piiCrypto,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepo = userRepo;
        this.addressRepo = addressRepo;
        this.orderRepo = orderRepo;
        this.userVoucherRepo = userVoucherRepo;
        this.feedbackRepo = feedbackRepo;
        this.pointTxRepo = pointTxRepo;
        this.loyaltyService = loyaltyService;
        this.piiCrypto = piiCrypto;
        this.passwordEncoder = passwordEncoder;
    }

    public record ProfileOverview(
            String fullName,
            String email,
            String phone,
            String membershipTier,
            long totalOrders,
            java.math.BigDecimal totalSpent,
            long activeVouchers,
            long feedbackCount,
            LoyaltyService.VipStatus vip,
            List<PointTransaction> pointHistory
    ) {}

    public record RedeemReq(@NotBlank String rewardKey) {}

    public record UpdateProfileReq(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @Pattern(regexp = "^$|^(0|\\+84)[0-9]{9,10}$", message = "Số điện thoại không hợp lệ") String phone
    ) {}

    public record ChangePasswordReq(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 8, max = 64) @Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$", message = "Mật khẩu mới phải gồm chữ hoa, chữ thường và số") String newPassword
    ) {}

    public record AddressReq(
            @NotBlank @Size(max = 50) String label,
            @NotBlank @Size(min = 2, max = 120) String receiverName,
            @NotBlank @Pattern(regexp = "^(0|\\+84)[0-9]{9,10}$", message = "Số điện thoại không hợp lệ") String receiverPhone,
            @NotBlank @Size(min = 8, max = 255) String address,
            boolean defaultAddress
    ) {}

    public record AddressView(Long id, String label, String receiverName, String receiverPhone, String address, boolean defaultAddress) {}

    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<ProfileOverview>> summary(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        User u = userRepo.findById(userId)
                .orElseThrow(() -> new BusinessException("Tài khoản không tồn tại.", HttpStatus.NOT_FOUND));
        var orders = orderRepo.findByUserIdOrderByCreatedAtDesc(userId);
        var validOrders = orders.stream().filter(o -> !"CANCELLED".equals(o.getStatus())).toList();
        java.math.BigDecimal spent = validOrders.stream()
                .map(o -> o.getTotalAmount())
                .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);
        LoyaltyService.VipStatus vip = loyaltyService.computeVipStatus(u.getRewardPoints(), spent);
        List<PointTransaction> txHistory = pointTxRepo.findTop20ByUserIdOrderByCreatedAtDesc(userId);
        long activeVouchers = userVoucherRepo.findByUserIdOrderByClaimedAtDesc(userId).stream()
                .filter(uv -> uv.getUsedAt() == null)
                .count();
        long feedbackCount = feedbackRepo.findByUserIdOrderByCreatedAtDesc(userId).size();
        return ResponseEntity.ok(ApiResponse.ok(new ProfileOverview(
                u.getFullName(), u.getEmail(), u.getPhone(), vip.vipName(),
                orders.size(), spent, activeVouchers, feedbackCount, vip, txHistory
        )));
    }

    @PostMapping("/points/redeem")
    public ResponseEntity<ApiResponse<LoyaltyService.RedeemResult>> redeemPoints(
            @Valid @RequestBody RedeemReq req,
            Authentication auth
    ) {
        Long userId = (Long) auth.getPrincipal();
        LoyaltyService.RedeemResult res = loyaltyService.redeemPoints(userId, req.rewardKey());
        return ResponseEntity.ok(ApiResponse.ok("Đã đổi " + res.voucherTitle() + " (" + res.voucherCode() + ")!", res));
    }

    @PatchMapping("/profile")
    @Transactional
    public ResponseEntity<ApiResponse<String>> updateProfile(@Valid @RequestBody UpdateProfileReq req, Authentication auth) {
        User u = userRepo.findById((Long) auth.getPrincipal())
                .orElseThrow(() -> new BusinessException("Tài khoản không tồn tại.", HttpStatus.NOT_FOUND));
        u.setFullName(req.fullName().trim());
        if (req.phone() != null && !req.phone().isBlank()) {
            u.setPhone(req.phone().trim());
        }
        userRepo.save(u);
        return ResponseEntity.ok(ApiResponse.ok("Đã cập nhật hồ sơ.", u.getFullName()));
    }

    @PatchMapping("/password")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> changePassword(@Valid @RequestBody ChangePasswordReq req, Authentication auth) {
        User u = userRepo.findById((Long) auth.getPrincipal())
                .orElseThrow(() -> new BusinessException("Tài khoản không tồn tại.", HttpStatus.NOT_FOUND));
        if (u.getPasswordHash() == null) {
            throw new BusinessException("Tài khoản đăng nhập Google không sử dụng mật khẩu nội bộ.");
        }
        if (!passwordEncoder.matches(req.currentPassword(), u.getPasswordHash())) {
            throw new BusinessException("Mật khẩu hiện tại không đúng.", HttpStatus.UNAUTHORIZED);
        }
        u.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepo.save(u);
        return ResponseEntity.ok(ApiResponse.ok("Đã đổi mật khẩu thành công.", null));
    }

    @GetMapping("/addresses")
    public ResponseEntity<ApiResponse<List<AddressView>>> listAddresses(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        List<AddressView> list = addressRepo.findByUserIdOrderByDefaultAddressDescIdDesc(userId).stream()
                .map(a -> new AddressView(
                        a.getId(), a.getLabel(), a.getReceiverName(),
                        piiCrypto.decrypt(a.getReceiverPhoneEncrypted()),
                        piiCrypto.decrypt(a.getAddressEncrypted()),
                        a.isDefaultAddress()
                )).toList();
        return ResponseEntity.ok(ApiResponse.ok(list));
    }

    @PostMapping("/addresses")
    @Transactional
    public ResponseEntity<ApiResponse<AddressView>> addAddress(@Valid @RequestBody AddressReq req, Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        if (req.defaultAddress()) {
            for (UserAddress existing : addressRepo.findByUserIdOrderByDefaultAddressDescIdDesc(userId)) {
                existing.setDefaultAddress(false);
                addressRepo.save(existing);
            }
        }
        UserAddress addr = new UserAddress();
        addr.setUserId(userId);
        addr.setLabel(req.label().trim());
        addr.setReceiverName(req.receiverName().trim());
        addr.setReceiverPhoneEncrypted(piiCrypto.encrypt(req.receiverPhone().trim()));
        addr.setReceiverPhoneMasked(piiCrypto.maskPhone(req.receiverPhone().trim()));
        addr.setAddressEncrypted(piiCrypto.encrypt(req.address().trim()));
        addr.setDefaultAddress(req.defaultAddress());
        UserAddress saved = addressRepo.save(addr);

        return ResponseEntity.ok(ApiResponse.ok("Đã lưu địa chỉ giao hàng.",
                new AddressView(saved.getId(), saved.getLabel(), saved.getReceiverName(),
                        req.receiverPhone().trim(), req.address().trim(), saved.isDefaultAddress())));
    }

    @DeleteMapping("/addresses/{id}")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> deleteAddress(@PathVariable Long id, Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        UserAddress addr = addressRepo.findById(id)
                .orElseThrow(() -> new BusinessException("Địa chỉ không tồn tại.", HttpStatus.NOT_FOUND));
        if (!addr.getUserId().equals(userId)) {
            throw new BusinessException("Không có quyền xóa địa chỉ này.", HttpStatus.FORBIDDEN);
        }
        addressRepo.delete(addr);
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa địa chỉ.", null));
    }
}
