package com.rodage.bakesync.config;

import java.util.ArrayList;
import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "bakesync")
public class AppProperties {

    private final Cors cors = new Cors();
    private final Storage storage = new Storage();
    private final Admin admin = new Admin();
    private final Payment payment = new Payment();

    public Cors getCors() {
        return cors;
    }

    public Storage getStorage() {
        return storage;
    }

    public Admin getAdmin() {
        return admin;
    }

    public Payment getPayment() {
        return payment;
    }

    public static class Cors {

        private List<String> allowedOrigins = new ArrayList<>();

        public List<String> getAllowedOrigins() {
            return allowedOrigins;
        }

        public void setAllowedOrigins(List<String> allowedOrigins) {
            this.allowedOrigins = allowedOrigins == null ? new ArrayList<>() : allowedOrigins;
        }
    }

    public static class Storage {

        private String baseDir = "./storage";

        public String getBaseDir() {
            return baseDir;
        }

        public void setBaseDir(String baseDir) {
            this.baseDir = baseDir;
        }
    }

    public static class Admin {

        private String email = "";
        private String password = "";
        private String name = "Bakery Administrator";

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }

        public String getPassword() {
            return password;
        }

        public void setPassword(String password) {
            this.password = password;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }
    }

    public static class Payment {

        private String provider = "none";
        private final Stripe stripe = new Stripe();

        public String getProvider() {
            return provider;
        }

        public void setProvider(String provider) {
            this.provider = provider;
        }

        public Stripe getStripe() {
            return stripe;
        }

        public static class Stripe {

            private String secretKey = "";
            private String webhookSecret = "";
            private String successUrl = "";
            private String cancelUrl = "";

            public String getSecretKey() {
                return secretKey;
            }

            public void setSecretKey(String secretKey) {
                this.secretKey = secretKey;
            }

            public String getWebhookSecret() {
                return webhookSecret;
            }

            public void setWebhookSecret(String webhookSecret) {
                this.webhookSecret = webhookSecret;
            }

            public String getSuccessUrl() {
                return successUrl;
            }

            public void setSuccessUrl(String successUrl) {
                this.successUrl = successUrl;
            }

            public String getCancelUrl() {
                return cancelUrl;
            }

            public void setCancelUrl(String cancelUrl) {
                this.cancelUrl = cancelUrl;
            }
        }
    }
}
