import { SessionView } from "@/components/SessionView";

type Params = { params: Promise<{ slug: string }> };

export default async function SessionPage({ params }: Params) {
  const { slug } = await params;
  return <SessionView slug={slug.toUpperCase()} />;
}
