package com.hostel.management;

import com.hostel.management.admin.Admin;
import com.hostel.management.admin.AdminRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner seedDefaultAdmin(AdminRepository adminRepository, PasswordEncoder passwordEncoder) {
        return args -> {
            if (adminRepository.count() == 0) {
                Admin admin = new Admin();
                admin.setName("Default Admin");
                admin.setEmail("admin@hostel.local");
                admin.setPassword(passwordEncoder.encode("ChangeMe123!"));
                admin.setPhoneNo("9999999999");
                admin.setIsActive(true);
                adminRepository.save(admin);
                System.out.println("Default admin created: admin@hostel.local / ChangeMe123!");
            }
        };
    }
}