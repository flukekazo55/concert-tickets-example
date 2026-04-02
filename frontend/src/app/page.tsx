type ApiHealthResponse = {
  status: string;
  service: string;
  timestamp: string;
  uptime: number;
};

type ApiStatus =
  | { ok: true; data: ApiHealthResponse; apiBaseUrl: string }
  | { ok: false; error: string; apiBaseUrl: string };

export const dynamic = 'force-dynamic';

async function getApiStatus(): Promise<ApiStatus> {
  const apiBaseUrl = process.env.API_BASE_URL ?? 'http://localhost:3001';

  try {
    const response = await fetch(`${apiBaseUrl}/health`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return {
        ok: false,
        apiBaseUrl,
        error: `API returned HTTP ${response.status}`,
      };
    }

    const data = (await response.json()) as ApiHealthResponse;
    return { ok: true, apiBaseUrl, data };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown API connection error';
    return { ok: false, apiBaseUrl, error: message };
  }
}

export default async function Home() {
  const apiStatus = await getApiStatus();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col justify-center gap-8 px-6 py-16 sm:px-12">
      <section className="space-y-4">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-zinc-500">
          Next.js + NestJS Starter
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-zinc-950">
          Concert Tickets Example
        </h1>
        <p className="max-w-2xl text-lg text-zinc-600">
          Docker-first setup with a Next.js frontend and a NestJS backend.
        </p>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-medium text-zinc-900">Backend Health</h2>
        {apiStatus.ok ? (
          <div className="mt-4 space-y-2 text-sm text-zinc-700">
            <p>
              Status:{' '}
              <span className="font-semibold text-emerald-600">
                {apiStatus.data.status}
              </span>
            </p>
            <p>Service: {apiStatus.data.service}</p>
            <p>Uptime: {apiStatus.data.uptime}s</p>
            <p>Checked at: {new Date(apiStatus.data.timestamp).toLocaleString()}</p>
          </div>
        ) : (
          <p className="mt-4 text-sm text-rose-600">
            Could not reach API at <code>{apiStatus.apiBaseUrl}</code>:{' '}
            {apiStatus.error}
          </p>
        )}
      </section>
    </main>
  );
}
