package com.jose.backend.demo;

import java.time.LocalTime;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.demo")
public record DemoProperties(boolean enabled, String resetTime, String zone) {

    public LocalTime resetAt() {
        return LocalTime.parse(resetTime);
    }
}
