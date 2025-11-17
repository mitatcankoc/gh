import speakeasy from 'speakeasy';
import QRCode from 'qrcode';

/**
 * Generates a new secret for 2FA authentication
 * @param userEmail - The user's email address (used in the QR code label)
 * @param issuer - The application name (default: 'GPT Account Manager')
 * @returns Object containing the secret in various formats
 */
export function generateSecret(userEmail: string, issuer: string = 'GPT Account Manager') {
  try {
    if (!userEmail) {
      throw new Error('User email is required');
    }

    const secret = speakeasy.generateSecret({
      name: `${issuer} (${userEmail})`,
      issuer: issuer,
      length: 32,
    });

    if (!secret.base32 || !secret.otpauth_url) {
      throw new Error('Failed to generate secret');
    }

    return {
      secret: secret.base32,
      otpauthUrl: secret.otpauth_url,
    };
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to generate secret: ${error.message}`);
    }
    throw new Error('Failed to generate secret: Unknown error');
  }
}

/**
 * Generates a QR code data URL from an otpauth URL
 * @param otpauthUrl - The otpauth URL from generateSecret
 * @returns Promise resolving to a data URL that can be used in an img src
 */
export async function generateQRCode(otpauthUrl: string): Promise<string> {
  try {
    if (!otpauthUrl) {
      throw new Error('OTP auth URL is required');
    }

    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl, {
      errorCorrectionLevel: 'H',
      type: 'image/png',
      width: 300,
      margin: 1,
    });

    return qrCodeDataUrl;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to generate QR code: ${error.message}`);
    }
    throw new Error('Failed to generate QR code: Unknown error');
  }
}

/**
 * Verifies a TOTP token against a secret
 * @param token - The 6-digit token from the user's authenticator app
 * @param secret - The base32 encoded secret
 * @param window - Time window for token validation (default: 1, allows ±30 seconds)
 * @returns Boolean indicating if the token is valid
 */
export function verifyToken(token: string, secret: string, window: number = 1): boolean {
  try {
    if (!token) {
      throw new Error('Token is required');
    }

    if (!secret) {
      throw new Error('Secret is required');
    }

    // Remove any spaces or dashes from the token
    const cleanToken = token.replace(/[\s-]/g, '');

    // Validate token format (should be 6 digits)
    if (!/^\d{6}$/.test(cleanToken)) {
      throw new Error('Token must be 6 digits');
    }

    const verified = speakeasy.totp.verify({
      secret: secret,
      encoding: 'base32',
      token: cleanToken,
      window: window,
    });

    return verified;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to verify token: ${error.message}`);
    }
    throw new Error('Failed to verify token: Unknown error');
  }
}

/**
 * Generates a current TOTP token (useful for testing)
 * @param secret - The base32 encoded secret
 * @returns The current 6-digit token
 */
export function generateToken(secret: string): string {
  try {
    if (!secret) {
      throw new Error('Secret is required');
    }

    const token = speakeasy.totp({
      secret: secret,
      encoding: 'base32',
    });

    return token;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to generate token: ${error.message}`);
    }
    throw new Error('Failed to generate token: Unknown error');
  }
}
