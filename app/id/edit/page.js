import Link from "next/link";
import TabBar from "../../TabBar";
import IdForm from "../../id-form";
import { loadId } from "@/lib/id";
import { patientFromReports } from "@/lib/patient";

export const dynamic = "force-dynamic";

export default async function EditIdPage() {
  const profile = await loadId();
  const suggestions = await patientFromReports();
  return (
    <div className="page">
      {/* The back link lives inside the form so it can warn about unsaved changes */}
      <IdForm initial={profile} suggestions={suggestions}>
        <Link href="/" className="small">
          ← My ID
        </Link>
      </IdForm>
      <TabBar active="id" />
    </div>
  );
}
