// Test environment setup for server tests.
// TRUST_PROXY=1 makes express parse X-Forwarded-For so each describe block
// can use a distinct X-Forwarded-For header and get its own IP rate-limit bucket.
process.env.TRUST_PROXY = "1";
