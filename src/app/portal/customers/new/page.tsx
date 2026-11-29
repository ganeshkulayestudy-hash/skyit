import { CustomerForm } from "@/components/portal/CustomerForm";
import { Notice, PageTitle, Panel, Shell } from "@/components/portal/Shell";
import { requireUser } from "@/server/auth";

export default async function NewCustomer({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const user = await requireUser({ roles: ["admin", "sales"] });
  const { err } = await searchParams;
  return (
    <Shell user={user}>
      <PageTitle title="Add customer" />
      {err && <Notice kind="error">Please check the details (GSTIN must be 15 characters).</Notice>}
      <Panel><CustomerForm /></Panel>
    </Shell>
  );
}
