package com.jose.backend.auth;

public class RegistrationDisabledException extends RuntimeException {
    public RegistrationDisabledException() {
        super("Registration is disabled in the demo");
    }
}
