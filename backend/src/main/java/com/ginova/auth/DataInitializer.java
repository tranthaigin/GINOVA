package com.ginova.auth;

import com.ginova.user.Role;
import com.ginova.user.User;
import com.ginova.user.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepo, PasswordEncoder passwordEncoder) {
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedUser("Ginova Owner", "owner@ginova.vn", "0900000000", "Owner@12345", Role.OWNER);
        seedUser("Ginova Admin", "admin@ginova.vn", "0900000001", "Admin@12345", Role.ADMIN);
        seedUser("Ginova Staff", "staff@ginova.vn", "0900000002", "Staff@12345", Role.STAFF);
        seedUser("Khách hàng Mẫu", "customer@ginova.vn", "0900000003", "Customer@123", Role.CUSTOMER);
    }

    private void seedUser(String name, String email, String phone, String rawPassword, Role role) {
        if (userRepo.existsByEmailIgnoreCase(email)) return;
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setPhone(phone);
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setRole(role);
        u.setAuthProvider("LOCAL");
        u.setEmailVerified(true);
        userRepo.save(u);
    }
}
