package com.jose.backend.demo;

import java.util.List;

public record DemoStatusResponse(
        boolean enabled, String resetTime, String timeZone, List<DemoAccountResponse> accounts) {

    static DemoStatusResponse off() {
        return new DemoStatusResponse(false, null, null, List.of());
    }
}
