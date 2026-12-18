package ma.commune.satisfaction.model;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "app_users")
public class AppUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Identifiant de connexion : l'email du citoyen ("admin" pour l'administrateur). */
    @Column(nullable = false, unique = true, length = 120)
    private String username;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false, length = 120)
    private String fullName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Role role;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    /** Dernière connexion (null = jamais connecté). */
    private LocalDateTime lastLoginAt;

    /** Nombre de connexions (inscription comprise). */
    @Column(nullable = false, columnDefinition = "INT NOT NULL DEFAULT 0")
    private int loginCount;

    public AppUser() {
    }

    public AppUser(String username, String password, String fullName, Role role) {
        this.username = username;
        this.password = password;
        this.fullName = fullName;
        this.role = role;
    }

    public Long getId() { return id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getLastLoginAt() { return lastLoginAt; }
    public int getLoginCount() { return loginCount; }

    /** Enregistre une connexion réussie. */
    public void recordLogin() {
        this.lastLoginAt = LocalDateTime.now();
        this.loginCount++;
    }
}
