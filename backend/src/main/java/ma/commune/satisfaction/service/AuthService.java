package ma.commune.satisfaction.service;

import ma.commune.satisfaction.dto.AuthDtos.AuthResponse;
import ma.commune.satisfaction.dto.AuthDtos.LoginRequest;
import ma.commune.satisfaction.dto.AuthDtos.RegisterRequest;
import ma.commune.satisfaction.exception.ApiException;
import ma.commune.satisfaction.model.AppUser;
import ma.commune.satisfaction.model.Role;
import ma.commune.satisfaction.repository.AppUserRepository;
import ma.commune.satisfaction.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(AppUserRepository userRepository, PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    /** Inscription publique : crée toujours un compte citoyen (USER), jamais ADMIN. */
    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String username = req.email().trim().toLowerCase(); // l'email sert d'identifiant
        if (userRepository.existsByUsername(username)) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_TAKEN");
        }
        AppUser user = new AppUser(username, passwordEncoder.encode(req.password()), req.fullName().trim(), Role.USER);
        user.recordLogin(); // l'inscription connecte directement le citoyen
        user = userRepository.save(user);
        return toResponse(user);
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {
        String username = req.email().trim().toLowerCase();
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(username, req.password()));
        AppUser user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "BAD_CREDENTIALS"));
        user.recordLogin(); // date et nombre de connexions, visibles par l'admin
        return toResponse(user);
    }

    private AuthResponse toResponse(AppUser user) {
        return new AuthResponse(jwtService.generateToken(user), user.getUsername(),
                user.getFullName(), user.getRole().name());
    }
}
