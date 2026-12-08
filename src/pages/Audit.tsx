import React from "react";
import { AuditTrail } from "../components/AuditTrail";
import { Page, PageHeader } from "../components/ui/kit";

export const Audit: React.FC = () => (
  <Page>
    <PageHeader
      title="Journal d'audit"
      description="Consultez l'historique complet des actions effectuées sur la plateforme."
    />
    <AuditTrail />
  </Page>
);
