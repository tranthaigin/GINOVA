package com.ginova.voucher;

import com.ginova.common.ApiResponse;
import com.ginova.voucher.VoucherService.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/vouchers")
public class VoucherController {

    private final VoucherService voucherService;

    public VoucherController(VoucherService voucherService) {
        this.voucherService = voucherService;
    }

    @GetMapping("/events")
    public ResponseEntity<ApiResponse<List<VoucherView>>> events(Authentication auth) {
        Long userId = (auth != null && auth.getPrincipal() instanceof Long id) ? id : null;
        return ResponseEntity.ok(ApiResponse.ok(voucherService.listEventVouchers(userId)));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<List<VoucherView>>> myWallet(Authentication auth) {
        return ResponseEntity.ok(ApiResponse.ok(voucherService.myWallet((Long) auth.getPrincipal())));
    }

    @PostMapping("/{id}/claim")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<VoucherView>> claim(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(ApiResponse.ok("Đã săn voucher vào kho của bạn!",
                voucherService.claimVoucher((Long) auth.getPrincipal(), id)));
    }

    @GetMapping("/preview")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<VoucherPreview>> preview(
            @RequestParam String code,
            @RequestParam BigDecimal subtotal,
            Authentication auth
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                voucherService.previewDiscount((Long) auth.getPrincipal(), code, subtotal)));
    }
}
