package com.ginova.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class AuthDtos {

    public record RegisterRequest(
            @NotBlank(message = "Họ tên không được để trống")
            @Size(min = 2, max = 120, message = "Họ tên từ 2 đến 120 ký tự")
            String fullName,

            @NotBlank(message = "Email không được để trống")
            @Email(message = "Email không đúng định dạng")
            String email,

            @Pattern(regexp = "^$|^(0|\\+84)[0-9]{9,10}$", message = "Số điện thoại không hợp lệ")
            String phone,

            @NotBlank(message = "Mật khẩu không được để trống")
            @Size(min = 8, max = 64, message = "Mật khẩu phải từ 8 đến 64 ký tự")
            @Pattern(
                    regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$",
                    message = "Mật khẩu phải có ít nhất 1 chữ hoa, 1 chữ thường và 1 chữ số"
            )
            String password
    ) {}

    public record VerifyOtpRequest(
            @NotBlank(message = "Email không được để trống")
            @Email(message = "Email không hợp lệ")
            String email,

            @NotBlank(message = "Mã OTP không được để trống")
            @Size(min = 12, max = 12, message = "Mã OTP phải gồm đúng 12 ký tự chữ và số")
            @Pattern(regexp = "^[A-Za-z0-9]{12}$", message = "Mã OTP chỉ gồm 12 ký tự chữ và số")
            String otp
    ) {}

    public record ResendOtpRequest(
            @NotBlank(message = "Email không được để trống")
            @Email(message = "Email không hợp lệ")
            String email
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email không được để trống")
            @Email(message = "Email không hợp lệ")
            String email,

            @NotBlank(message = "Mật khẩu không được để trống")
            String password
    ) {}

    public record GoogleLoginRequest(
            @NotBlank(message = "Google ID Token không được để trống")
            String idToken
    ) {}

    public record UserSummary(
            Long id,
            String fullName,
            String email,
            String phoneMasked,
            String role,
            String authProvider
    ) {}

    public record AuthResponse(
            String accessToken,
            UserSummary user
    ) {}

    public record OtpPendingResponse(
            String email,
            long expiresInSeconds
    ) {}
}
