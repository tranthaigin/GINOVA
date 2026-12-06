package com.ginova.auth;

import com.ginova.auth.AuthDtos.*;
import com.ginova.common.ApiResponse;
import com.ginova.user.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepo;

    public AuthController(AuthService authService, UserRepository userRepo) {
        this.authService = authService;
        this.userRepo = userRepo;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<OtpPendingResponse>> register(
            @Valid @RequestBody RegisterRequest req,
            HttpServletRequest httpReq
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Mã OTP 12 ký tự đã được gửi đến email (hiệu lực 3 phút).",
                authService.register(req, httpReq)
        ));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<ApiResponse<AuthResponse>> verifyOtp(
            @Valid @RequestBody VerifyOtpRequest req,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Xác thực tài khoản thành công.",
                authService.verifyRegisterOtp(req, httpReq, httpRes)
        ));
    }

    @PostMapping("/resend-otp")
    public ResponseEntity<ApiResponse<OtpPendingResponse>> resendOtp(@Valid @RequestBody ResendOtpRequest req) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Đã gửi lại mã OTP 12 ký tự.",
                authService.resendOtp(req)
        ));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest req,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đăng nhập thành công.", authService.login(req, httpReq, httpRes)));
    }

    @PostMapping("/google")
    public ResponseEntity<ApiResponse<AuthResponse>> googleLogin(
            @Valid @RequestBody GoogleLoginRequest req,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Đăng nhập Google thành công.", authService.loginWithGoogle(req, httpReq, httpRes)));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<AuthResponse>> refresh(
            @CookieValue(name = "ginova_refresh", required = false) String refreshToken,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes
    ) {
        return ResponseEntity.ok(ApiResponse.ok(authService.refresh(refreshToken, httpReq, httpRes)));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            @CookieValue(name = "ginova_refresh", required = false) String refreshToken,
            HttpServletResponse httpRes
    ) {
        authService.logout(refreshToken, httpRes);
        return ResponseEntity.ok(ApiResponse.ok("Đã đăng xuất.", null));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserSummary>> me(Authentication auth) {
        if (auth == null || auth.getPrincipal() == null) {
            return ResponseEntity.status(401).body(ApiResponse.fail("Chưa đăng nhập."));
        }
        Long userId = (Long) auth.getPrincipal();
        var user = userRepo.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.status(401).body(ApiResponse.fail("Phiên không hợp lệ."));
        }
        return ResponseEntity.ok(ApiResponse.ok(authService.toSummary(user)));
    }
}
