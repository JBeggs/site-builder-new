/**
 * Run with: MOCK_API=true npx tsx scripts/onboarding-auth-smoke.mjs
 */
import { authenticateOnboardingOwner } from '../src/lib/server/onboarding-auth.ts';

process.env.MOCK_API = 'true';

const baseState = {
  phase: 'review',
  email: 'owner@test.com',
  password: 'Secret123!',
  companyName: 'Test Co',
  products: [],
  layoutOptionsOffered: ['modern'],
};

async function expectCode(name, scenario, code) {
  process.env.MOCK_AUTH_SCENARIO = scenario;
  try {
    await authenticateOnboardingOwner(baseState);
    console.error(`✗ ${name}: expected ${code}`);
    process.exitCode = 1;
  } catch (err) {
    if (err.code === code) {
      console.log(`✓ ${name}`);
    } else {
      console.error(`✗ ${name}: got ${err.code}`, err.userMessage);
      process.exitCode = 1;
    }
  }
}

process.env.MOCK_AUTH_SCENARIO = 'happy';
const auth = await authenticateOnboardingOwner(baseState);
if (auth.accessToken) {
  console.log('✓ happy path');
} else {
  console.error('✗ happy path: missing token');
  process.exitCode = 1;
}

await expectCode('email not verified', 'verify_required', 'email_not_verified');
await expectCode(
  'existing email wrong password',
  'wrong_password_existing',
  'email_registered_wrong_password'
);

console.log('onboarding-auth-smoke done');