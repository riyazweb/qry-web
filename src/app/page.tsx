import { QrClipboardBoard } from "@/components/QrClipboardBoard";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ text?: string; user?: string }>;
}) {
  const params = await searchParams;
  return (
    <QrClipboardBoard
      initialUsername={params.user}
      initialSharedText={params.text}
    />
  );
}
