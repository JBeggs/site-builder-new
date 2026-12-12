import { NextResponse } from 'next/server';

/**
 * E2E-only mock OpenAI-compatible chat completions for answer review and owner SEO tests.
 * Enabled when NEXT_PUBLIC_E2E_TEST_HELPERS=true (see e2e/start-server.sh AI_BASE_URL).
 */
export async function POST(request: Request) {
  if (process.env.E2E_TEST_HELPERS !== 'true' && process.env.NEXT_PUBLIC_E2E_TEST_HELPERS !== 'true') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  let body: { messages?: { role?: string; content?: string }[] };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }

  const payload = JSON.stringify(body.messages ?? []);
  const isAnswerReview = /onboarding form answers/i.test(payload);
  if (!isAnswerReview) {
    return NextResponse.json({ error: 'high demand' }, { status: 503 });
  }

  const fixes = [
    {
      field: 'whatYouSell',
      fieldLabel: 'What you sell',
      currentValue: 'widgets',
      suggestedValue: 'quality widgets',
      reason: 'Add a short qualifier for clarity.',
    },
  ];

  return NextResponse.json({
    choices: [
      {
        message: {
          content: JSON.stringify({ fixes }),
        },
      },
    ],
  });
}