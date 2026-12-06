package com.ginova.auth;

import com.ginova.common.BusinessException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

@Service
public class OtpService {

    private static final String ALPHANUM = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int OTP_LENGTH = 12;
    private static final int MAX_ATTEMPTS = 5;
    private static final long RESEND_COOLDOWN_SECONDS = 45;

    private final EmailOtpRepository otpRepo;
    private final PasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;
    private final SecureRandom random = new SecureRandom();
    private final long otpTtlSeconds;
    private final long lockoutMinutes;
    private final String fromAddress;

    public OtpService(
            EmailOtpRepository otpRepo,
            PasswordEncoder passwordEncoder,
            JavaMailSender mailSender,
            @Value("${ginova.security.otp-ttl-seconds:180}") long otpTtlSeconds,
            @Value("${ginova.security.lockout-minutes:15}") long lockoutMinutes,
            @Value("${spring.mail.username:no-reply@ginova.vn}") String fromAddress
    ) {
        this.otpRepo = otpRepo;
        this.passwordEncoder = passwordEncoder;
        this.mailSender = mailSender;
        this.otpTtlSeconds = otpTtlSeconds;
        this.lockoutMinutes = lockoutMinutes;
        this.fromAddress = fromAddress;
    }

    @Transactional
    public long issueOtp(String email, String purpose) {
        Optional<EmailOtp> latestOpt = otpRepo.findTopByEmailIgnoreCaseAndPurposeOrderByCreatedAtDesc(email, purpose);
        if (latestOpt.isPresent()) {
            EmailOtp latest = latestOpt.get();
            if (latest.getLockedUntil() != null && latest.getLockedUntil().isAfter(Instant.now())) {
                long mins = Math.max(1, Duration.between(Instant.now(), latest.getLockedUntil()).toMinutes() + 1);
                throw new BusinessException(
                        "Tài khoản tạm khóa xác thực OTP do nhập sai quá 5 lần. Thử lại sau " + mins + " phút.",
                        HttpStatus.TOO_MANY_REQUESTS
                );
            }
            long elapsed = Duration.between(latest.getCreatedAt(), Instant.now()).getSeconds();
            if (!latest.isConsumed() && elapsed < RESEND_COOLDOWN_SECONDS) {
                throw new BusinessException(
                        "Vui lòng đợi " + (RESEND_COOLDOWN_SECONDS - elapsed) + " giây trước khi gửi lại OTP.",
                        HttpStatus.TOO_MANY_REQUESTS
                );
            }
        }

        String rawOtp = generateAlphanumericOtp(OTP_LENGTH);
        EmailOtp entity = new EmailOtp();
        entity.setEmail(email.trim().toLowerCase());
        entity.setPurpose(purpose);
        entity.setOtpHash(passwordEncoder.encode(rawOtp));
        entity.setExpiresAt(Instant.now().plusSeconds(otpTtlSeconds));
        otpRepo.save(entity);

        sendOtpEmail(email, rawOtp);
        return otpTtlSeconds;
    }

    @Transactional(noRollbackFor = BusinessException.class)
    public void verifyOtp(String email, String purpose, String rawInputOtp) {
        EmailOtp otp = otpRepo.findTopByEmailIgnoreCaseAndPurposeOrderByCreatedAtDesc(email, purpose)
                .orElseThrow(() -> new BusinessException("Không tìm thấy yêu cầu OTP hợp lệ. Vui lòng gửi lại mã."));

        Instant now = Instant.now();
        if (otp.getLockedUntil() != null && otp.getLockedUntil().isAfter(now)) {
            long mins = Math.max(1, Duration.between(now, otp.getLockedUntil()).toMinutes() + 1);
            throw new BusinessException(
                    "Bạn đã nhập sai OTP quá 5 lần. Vui lòng thử lại sau " + mins + " phút.",
                    HttpStatus.TOO_MANY_REQUESTS
            );
        }
        if (otp.isConsumed()) {
            throw new BusinessException("Mã OTP này đã được sử dụng. Vui lòng yêu cầu mã mới.");
        }
        if (otp.getExpiresAt().isBefore(now)) {
            throw new BusinessException("Mã OTP đã hết hạn (quá 3 phút). Vui lòng gửi lại mã mới.");
        }

        String normalized = rawInputOtp.trim().toUpperCase();
        if (!passwordEncoder.matches(normalized, otp.getOtpHash())) {
            int nextAttempts = otp.getAttempts() + 1;
            otp.setAttempts(nextAttempts);
            if (nextAttempts >= MAX_ATTEMPTS) {
                otp.setLockedUntil(now.plus(Duration.ofMinutes(lockoutMinutes)));
                otpRepo.save(otp);
                throw new BusinessException(
                        "Nhập sai OTP 5 lần liên tiếp. Xác thực bị khóa " + lockoutMinutes + " phút.",
                        HttpStatus.TOO_MANY_REQUESTS
                );
            }
            otpRepo.save(otp);
            throw new BusinessException(
                    "Mã OTP không chính xác. Bạn còn " + (MAX_ATTEMPTS - nextAttempts) + " lần thử."
            );
        }

        otp.setConsumed(true);
        otpRepo.save(otp);
    }

    private String generateAlphanumericOtp(int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(ALPHANUM.charAt(random.nextInt(ALPHANUM.length())));
        }
        return sb.toString();
    }

    private void sendOtpEmail(String to, String otpCode) {
        try {
            MimeMessage msg = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");
            helper.setFrom(fromAddress, "GINOVA Security");
            helper.setTo(to);
            helper.setSubject("[GINOVA] Mã xác thực tài khoản (hiệu lực 3 phút)");
            String html = """
                <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0b0f19;color:#f8fafc;border-radius:16px;border:1px solid #1e293b;">
                  <h2 style="margin:0 0 8px;color:#38bdf8;">GINOVA</h2>
                  <p style="margin:0 0 16px;color:#94a3b8;">Mã xác thực OTP 12 ký tự của bạn (chỉ có hiệu lực trong <strong>3 phút</strong>):</p>
                  <div style="padding:16px;background:#111827;border:1px dashed #38bdf8;border-radius:12px;text-align:center;font-size:22px;font-weight:700;letter-spacing:3px;color:#ffffff;">
                    %s
                  </div>
                  <p style="margin:16px 0 0;font-size:13px;color:#64748b;">Không chia sẻ mã này cho bất kỳ ai. Nếu nhập sai 5 lần, hệ thống sẽ tạm khóa để bảo vệ tài khoản.</p>
                </div>
                """.formatted(otpCode);
            helper.setText(html, true);
            mailSender.send(msg);
        } catch (Exception e) {
            throw new BusinessException("Không thể gửi email OTP lúc này. Vui lòng kiểm tra cấu hình SMTP.", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }
}
