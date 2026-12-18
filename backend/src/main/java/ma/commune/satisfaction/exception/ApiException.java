package ma.commune.satisfaction.exception;

import org.springframework.http.HttpStatus;

/** Erreur métier : le "code" est traduit côté frontend (arabe / français). */
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String code) {
        super(code);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
