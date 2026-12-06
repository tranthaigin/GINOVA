package com.ginova.auth;

import com.ginova.auth.AuthDtos.*;
import com.ginova.common.*;
import com.ginova.user.Role;
import com.ginova.user.User;
import com.ginova.user.UserRepository;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Collections;
import java.util.UUID;

@Service
public class AuthService {

    private static final String PURPOSE_REGISTER = "REGISTER";
    private static final int MAX_FAILED_LOGINS = 5;

    private final UserRepository userRepo;
    private final RefreshTokenRepository refreshRepo;
    private final OtpService otpService;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final PiiCryptoService piiCrypto;
    private final AuditService auditService;
    private final String googleClientId;
    private final long lockoutMinutes;
    private final boolean cookieSecure;

    public AuthService(
            UserRepository userRepo,
            RefreshTokenRepository refreshRepo,
            OtpService otpService,
            JwtService jwtService,
            PasswordEncoder passwordEncoder,
            PiiCryptoService piiCrypto,
            AuditService auditService,
            @Value("${ginova.google.client-id:}") String googleClientId,
            @Value("${ginova.security.lockout-minutes:15}") long lockoutMinutes,
            @Value("${ginova.security.cookie-secure:false}") boolean cookieSecure
    ) {
        this.userRepo = userRepo;
        this.refreshRepo = refreshRepo;
        this.otpService = otpService;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
        this.piiCrypto = piiCrypto;
        this.auditService = auditService;
        this.googleClientId = googleClientId;
        this.lockoutMinutes = lockoutMinutes;
        this.cookieSecure = cookieSecure;
    }

    @Transactional
    public OtpPendingResponse register(RegisterRequest req, HttpServletRequest httpReq) {
        String email = req.email().trim().toLowerCase();
        String phone = (req.phone() != null && !req.phone().isBlank()) ? req.phone().trim() : null;

        User existing = userRepo.findByEmailIgnoreCase(email).orElse(null);
        if (existing != null && existing.isEmailVerified()) {
            throw new BusinessException("Email này đã được đăng ký.", HttpStatus.CONFLICT);
        }
        if (phone != null && existing == null && userRepo.existsByPhone(phone)) {
            throw new BusinessException("Số điện thoại này đã được sử dụng.", HttpStatus.CONFLICT);
        }

        User user = existing != null ? existing : new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setPhone(phone);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(Role.CUSTOMER);
        user.setAuthProvider("LOCAL");
        user.setEmailVerified(false);
        userRepo.save(user);

        long ttl = otpService.issueOtp(email, PURPOSE_REGISTER);
        auditService.log(user.getId(), "CUSTOMER", "REGISTER_OTP_SENT", "USER", String.valueOf(user.getId()),
                "OTP sent to " + piiCrypto.maskEmail(email), RateLimitFilter.extractIp(httpReq));
        return new OtpPendingResponse(email, ttl);
    }

    @Transactional(noRollbackFor = BusinessException.class)
    public AuthResponse verifyRegisterOtp(VerifyOtpRequest req, HttpServletRequest httpReq, HttpServletResponse httpRes) {
        String email = req.email().trim().toLowerCase();
        User user = userRepo.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new BusinessException("Tài khoản không tồn tại.", HttpStatus.NOT_FOUND));

        otpService.verifyOtp(email, PURPOSE_REGISTER, req.otp());
        user.setEmailVerified(true);
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepo.save(user);

        auditService.log(user.getId(), user.getRole().name(), "EMAIL_VERIFIED", "USER", String.valueOf(user.getId()),
                "Account verified via 12-char OTP", RateLimitFilter.extractIp(httpReq));
        return issueSession(user, httpReq, httpRes);
    }

    public OtpPendingResponse resendOtp(ResendOtpRequest req) {
        String email = req.email().trim().toLowerCase();
        User user = userRepo.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new BusinessException("Email chưa được đăng ký.", HttpStatus.NOT_FOUND));
        if (user.isEmailVerified()) {
            throw new BusinessException("Email này đã được xác thực.");
        }
        long ttl = otpService.issueOtp(email, PURPOSE_REGISTER);
        return new OtpPendingResponse(email, ttl);
    }

    @Transactional(noRollbackFor = BusinessException.class)
    public AuthResponse login(LoginRequest req, HttpServletRequest httpReq, HttpServletResponse httpRes) {
        String email = req.email().trim().toLowerCase();
        User user = userRepo.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new BusinessException("Email hoặc mật khẩu không đúng.", HttpStatus.UNAUTHORIZED));

        Instant now = Instant.now();
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(now)) {
            long mins = Math.max(1, Duration.between(now, user.getLockedUntil()).toMinutes() + 1);
            throw new BusinessException(
                    "Tài khoản tạm khóa do đăng nhập sai 5 lần. Thử lại sau " + mins + " phút.",
                    HttpStatus.TOO_MANY_REQUESTS
            );
        }

        if (user.getPasswordHash() == null || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            int nextFails = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(nextFails);
            if (nextFails >= MAX_FAILED_LOGINS) {
                user.setLockedUntil(now.plus(Duration.ofMinutes(lockoutMinutes)));
                userRepo.save(user);
                auditService.log(user.getId(), user.getRole().name(), "LOGIN_LOCKED", "USER", String.valueOf(user.getId()),
                        "Locked for 5 failed attempts", RateLimitFilter.extractIp(httpReq));
                throw new BusinessException(
                        "Đăng nhập sai 5 lần liên tiếp. Tài khoản bị khóa " + lockoutMinutes + " phút.",
                        HttpStatus.TOO_MANY_REQUESTS
                );
            }
            userRepo.save(user);
            throw new BusinessException(
                    "Email hoặc mật khẩu không đúng. Còn " + (MAX_FAILED_LOGINS - nextFails) + " lần thử.",
                    HttpStatus.UNAUTHORIZED
            );
        }

        if (!user.isEmailVerified()) {
            throw new BusinessException("Email chưa được xác thực OTP. Vui lòng kiểm tra hộp thư.", HttpStatus.FORBIDDEN);
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepo.save(user);

        auditService.log(user.getId(), user.getRole().name(), "LOGIN_SUCCESS", "USER", String.valueOf(user.getId()),
                "Password login", RateLimitFilter.extractIp(httpReq));
        return issueSession(user, httpReq, httpRes);
    }

    @Transactional
    public AuthResponse loginWithGoogle(GoogleLoginRequest req, HttpServletRequest httpReq, HttpServletResponse httpRes) {
        if (googleClientId == null || googleClientId.isBlank()) {
            throw new BusinessException("Google OAuth2 chưa được cấu hình GOOGLE_CLIENT_ID.", HttpStatus.SERVICE_UNAVAILABLE);
        }
        try {
            GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), GsonFactory.getDefaultInstance())
                    .setAudience(Collections.singletonList(googleClientId))
                    .build();
            GoogleIdToken idToken = verifier.verify(req.idToken());
            if (idToken == null) {
                throw new BusinessException("Google Token không hợp lệ hoặc đã hết hạn.", HttpStatus.UNAUTHORIZED);
            }

            GoogleIdToken.Payload payload = idToken.getPayload();
            String sub = payload.getSubject();
            String email = payload.getEmail().trim().toLowerCase();
            String name = (String) payload.get("name");

            User user = userRepo.findByGoogleSub(sub)
                    .or(() -> userRepo.findByEmailIgnoreCase(email))
                    .orElseGet(() -> {
                        User created = new User();
                        created.setEmail(email);
                        created.setFullName(name != null && !name.isBlank() ? name : email.split("@")[0]);
                        created.setRole(Role.CUSTOMER);
                        created.setAuthProvider("GOOGLE");
                        created.setGoogleSub(sub);
                        created.setEmailVerified(true);
                        return created;
                    });

            if (user.getGoogleSub() == null) {
                user.setGoogleSub(sub);
            }
            user.setEmailVerified(true);
            userRepo.save(user);

            auditService.log(user.getId(), user.getRole().name(), "GOOGLE_LOGIN", "USER", String.valueOf(user.getId()),
                    "Google OAuth login", RateLimitFilter.extractIp(httpReq));
            return issueSession(user, httpReq, httpRes);
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException("Xác thực Google thất bại.", HttpStatus.UNAUTHORIZED);
        }
    }

    @Transactional
    public AuthResponse refresh(String rawRefreshToken, HttpServletRequest httpReq, HttpServletResponse httpRes) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new BusinessException("Phiên đăng nhập đã hết hạn.", HttpStatus.UNAUTHORIZED);
        }
        String hash = jwtService.hashToken(rawRefreshToken);
        RefreshToken stored = refreshRepo.findByTokenHash(hash)
                .orElseThrow(() -> new BusinessException("Refresh token không hợp lệ.", HttpStatus.UNAUTHORIZED));

        if (stored.isRevoked() || stored.getExpiresAt().isBefore(Instant.now())) {
            throw new BusinessException("Refresh token đã bị thu hồi hoặc hết hạn.", HttpStatus.UNAUTHORIZED);
        }

        stored.setRevoked(true);
        refreshRepo.save(stored);

        User user = userRepo.findById(stored.getUserId())
                .orElseThrow(() -> new BusinessException("Tài khoản không tồn tại.", HttpStatus.UNAUTHORIZED));
        return issueSession(user, httpReq, httpRes);
    }

    @Transactional
    public void logout(String rawRefreshToken, HttpServletResponse httpRes) {
        if (rawRefreshToken != null && !rawRefreshToken.isBlank()) {
            refreshRepo.findByTokenHash(jwtService.hashToken(rawRefreshToken)).ifPresent(rt -> {
                rt.setRevoked(true);
                refreshRepo.save(rt);
            });
        }
        ResponseCookie clearCookie = ResponseCookie.from("ginova_refresh", "")
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Lax")
                .path("/api/auth")
                .maxAge(0)
                .build();
        httpRes.addHeader(HttpHeaders.SET_COOKIE, clearCookie.toString());
    }

    public UserSummary toSummary(User user) {
        return new UserSummary(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone() != null ? piiCrypto.maskPhone(user.getPhone()) : null,
                user.getRole().name(),
                user.getAuthProvider()
        );
    }

    private AuthResponse issueSession(User user, HttpServletRequest httpReq, HttpServletResponse httpRes) {
        String accessToken = jwtService.generateAccessToken(user);
        String rawRefresh = UUID.randomUUID() + "." + UUID.randomUUID();

        RefreshToken rt = new RefreshToken();
        rt.setUserId(user.getId());
        rt.setTokenHash(jwtService.hashToken(rawRefresh));
        rt.setExpiresAt(Instant.now().plusMillis(jwtService.getRefreshExpirationMs()));
        rt.setUserAgent(httpReq.getHeader("User-Agent"));
        rt.setIpAddress(RateLimitFilter.extractIp(httpReq));
        refreshRepo.save(rt);

        ResponseCookie cookie = ResponseCookie.from("ginova_refresh", rawRefresh)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Lax")
                .path("/api/auth")
                .maxAge(Duration.ofMillis(jwtService.getRefreshExpirationMs()))
                .build();
        httpRes.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        return new AuthResponse(accessToken, toSummary(user));
    }
}
