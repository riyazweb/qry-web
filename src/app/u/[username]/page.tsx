import { QrClipboardBoard } from "@/components/QrClipboardBoard";

export default async function UserBoardPage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ text?: string }>;
}) {
  const { username } = await params;
  const query = await searchParams;
  return (
    <QrClipboardBoard
      initialUsername={decodeURIComponent(username)}
      initialSharedText={query.text}
    />
  );
}
