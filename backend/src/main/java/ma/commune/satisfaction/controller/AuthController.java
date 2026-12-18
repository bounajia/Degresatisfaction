package ma.commune.satisfaction.controller;

import jakarta.validation.Valid;
import ma.commune.satisfaction.dto.AuthDtos.AuthResponse;
import ma.commune.satisfaction.dto.AuthDtos.LoginRequest;
import ma.commune.satisfaction.dto.AuthDtos.RegisterRequest;
import ma.commune.satisfaction.service.AuthService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        return authService.register(req);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req);
    }
}
