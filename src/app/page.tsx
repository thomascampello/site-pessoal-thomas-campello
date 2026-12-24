import { redirect } from 'next/navigation';

export default async function RootPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  if (params.code || params.token_hash || params.error || params.error_code) {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (typeof value === 'string') {
        qs.append(key, value);
      } else if (Array.isArray(value)) {
        for (const item of value) {
          qs.append(key, item);
        }
      }
    }
    redirect(`/auth/callback?${qs.toString()}`);
  }
  redirect('/pt');
}
