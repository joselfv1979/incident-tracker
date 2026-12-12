package com.jose.backend.demo;

import com.jose.backend.auth.AuthService;
import com.jose.backend.auth.LoginResponse;
import com.jose.backend.demo.DemoData.DemoPerson;
import com.jose.backend.user.Role;
import com.jose.backend.user.User;
import com.jose.backend.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DemoService {

    private final DemoProperties properties;
    private final UserRepository users;
    private final AuthService authService;

    public DemoService(DemoProperties properties, UserRepository users, AuthService authService) {
        this.properties = properties;
        this.users = users;
        this.authService = authService;
    }

    public DemoStatusResponse status() {
        if (!properties.enabled()) {
            return DemoStatusResponse.off();
        }
        return new DemoStatusResponse(
                true,
                properties.resetAt().toString(),
                properties.zone(),
                DemoData.ACCOUNTS.stream()
                        .map(person -> new DemoAccountResponse(person.role(), person.name()))
                        .toList());
    }

    /** Logs in as the demo account of a role. It does not exist outside the demo mode. */
    public LoginResponse login(Role role) {
        if (!properties.enabled()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        DemoPerson person = DemoData.ACCOUNTS.stream()
                .filter(account -> account.role() == role)
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "No demo account for that role"));
        User user = users.findByEmail(person.email())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE, "The demo is being reset. Try again in a moment"));
        return authService.issueToken(user);
    }
}
