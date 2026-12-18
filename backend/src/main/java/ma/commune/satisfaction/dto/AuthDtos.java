package ma.commune.satisfaction.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    /** "email" : l'email du compte (les anciens comptes et "admin" gardent leur identifiant). */
    public record LoginRequest(@NotBlank String email, @NotBlank String password) {
    }

    public record RegisterRequest(
            @NotBlank @Email @Size(max = 120) String email,
            @NotBlank @Size(min = 6, max = 100) String password,
            @NotBlank @Size(max = 120) String fullName) {
    }

    public record AuthResponse(String token, String username, String fullName, String role) {
    }
}
