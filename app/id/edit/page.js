import Link from "next/link";
import TabBar from "../../TabBar";
import IdForm from "../../id-form";
import { loadId } from "@/lib/id";

export const dynamic = "force-dynamic";

export default async function EditIdPage() {
  const profile = await loadId();
  return (
    <div className="page">
      <div className="top-bar">
        <Link href="/" className="small">
          ← My ID
        </Link>
      </div>
      <h1>Edit my ID</h1>
      <p className="small" style={{ marginTop: 4, marginBottom: 8 }}>
        Fill in what you know. Empty sections show as &quot;Not recorded&quot;.
      </p>
      <IdForm initial={profile} />
      <TabBar active="id" />
    </div>
  );
}
