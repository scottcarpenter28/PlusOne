"""Tests for JWT and password utilities in security.py."""

from app.security import (
    create_access_token,
    decode_access_token,
    verify_password,
    hash_password,
    generate_refresh_token,
    hash_refresh_token,
    verify_refresh_token,
)


class TestCreateAccessJwt:
    def test_create_and_decode_round_trip(self):
        """Token can be decoded and returns the subject."""
        token = create_access_token("user-123")
        subject = decode_access_token(token)
        assert subject == "user-123"

    def test_different_subjects_produce_different_tokens(self):
        token_a = create_access_token("user-a")
        token_b = create_access_token("user-b")
        assert token_a != token_b

    def test_decode_valid_returns_string(self):
        token = create_access_token(42)
        subject = decode_access_token(token)
        assert isinstance(subject, str)

    def test_decode_invalid_token_returns_none(self):
        result = decode_access_token("not-a-real-token.eyJ9.fake")
        assert result is None

    def test_decode_empty_string_returns_none(self):
        result = decode_access_token("")
        assert result is None

    def test_decode_none_returns_none(self):
        result = decode_access_token(None)  # type: ignore[arg-type]
        assert result is None


class TestPasswordHelpers:
    def test_hash_and_verify_round_trip(self):
        """Hashed password verifies correctly against the plain text."""
        hashed = hash_password("super-secret")
        assert verify_password("super-secret", hashed)

    def test_wrong_password_returns_false(self):
        hashed = hash_password("correct-password")
        assert not verify_password("wrong-password", hashed)

    def test_hash_is_unique_each_call(self):
        """Each call to hash_password produces a different hash (due to salt)."""
        hashed1 = hash_password("same-password")
        hashed2 = hash_password("same-password")
        assert hashed1 != hashed2

    def test_hash_does_not_equal_plain_text(self):
        plain = "my-pass"
        hashed = hash_password(plain)
        assert hashed != plain

    def test_hash_is_long_enough(self):
        hashed = hash_password("password")
        assert len(hashed) > 50


class TestRefreshTokenHelpers:
    def test_generate_refresh_token_is_non_empty(self):
        token = generate_refresh_token()
        assert isinstance(token, str)
        assert len(token) > 0

    def test_generated_token_is_hex_string(self):
        """Refresh tokens should be hex (32 bytes → 64 hex chars)."""
        token = generate_refresh_token()
        int(token, 16)  # raises ValueError if not valid hex

    def test_hash_and_verify_refresh_round_trip(self):
        plain_token = "test-refresh-token-value"
        hashed = hash_refresh_token(plain_token)
        assert verify_refresh_token(hashed, plain_token)

    def test_wrong_refresh_token_returns_false(self):
        plain_token = "correct-refresh"
        hashed = hash_refresh_token(plain_token)
        assert not verify_refresh_token(hashed, "wrong-refresh")

    def test_different_plain_tokens_hash_differently(self):
        h1 = hash_refresh_token("token-a")
        h2 = hash_refresh_token("token-b")
        assert h1 != h2
