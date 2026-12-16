import { QrClipboardBoard } from "@/components/QrClipboardBoard";

export default async function UsernameClipPage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string; clipId: string }>;
  searchParams: Promise<{ text?: string }>;
}) {
  const { username, clipId } = await params;
  const query = await searchParams;
  return (
    <QrClipboardBoard
      initialUsername={decodeURIComponent(username)}
      initialClipId={decodeURIComponent(clipId)}
      initialSharedText={query.text}
    />
  );
}
