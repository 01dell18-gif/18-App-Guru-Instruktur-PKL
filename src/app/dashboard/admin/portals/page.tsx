import { PortalDirectoryClient } from "@/components/PortalDirectoryClient";

export default function AdminPortalsPage() {
  return (
    <PortalDirectoryClient
      isAdmin={true}
      apiBase="/api/admin/portals"
      reportBase="/reports/admin-portals"
      wordApiBase="/api/admin/portals/export-word"
    />
  );
}
