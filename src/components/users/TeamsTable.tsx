import React from "react";
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  UserX,
} from "lucide-react";
import { css } from "styled-system/css";
import { Badge, Button, Count, Select, Spinner, Table, text } from "../ui/kit";
import { ProfileCircle } from "../ui/ProfileCircle";
import { RoleBadge } from "../ui/RoleBadge";
import type { Company, User } from "./types";

interface MemberActions {
  currentUserId?: string;
  /** Member whose update is in progress. */
  busyMemberId: string | null;
  canManage: boolean;
  onRoleChange: (companyId: string, memberId: string, role: string) => void;
  onActiveChange: (
    companyId: string,
    memberId: string,
    isActive: boolean,
  ) => void;
}

interface TeamsTableProps extends MemberActions {
  companies: Company[];
  onToggle: (companyId: string) => void;
}

const row = css({ display: "flex", alignItems: "center", gap: "2.5" });
const names = css({
  display: "grid",
  gap: "0.5",
  minW: 0,
  maxW: { base: "170px", sm: "280px" },
  textAlign: "left",
});
const ellipsis = css({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});
const identifier = css({
  fontFamily: "mono",
  fontSize: "xs",
  color: "muted",
  whiteSpace: "nowrap",
});

/** Companies, each followed by its members when expanded. */
export const TeamsTable: React.FC<TeamsTableProps> = ({
  companies,
  onToggle,
  ...actions
}) => {
  const columns = actions.canManage ? 4 : 3;
  return (
    <Table>
      <thead>
        <tr>
          <th>Nom</th>
          <th>Rôle</th>
          {actions.canManage && <th>Accès</th>}
          <th>Identifiant</th>
        </tr>
      </thead>
      <tbody>
        {companies.map((company) => (
          <React.Fragment key={company.id}>
            <CompanyRow
              company={company}
              canManage={actions.canManage}
              onToggle={() => onToggle(company.id)}
            />
            {company.isExpanded &&
              (!company.members ? (
                <tr>
                  <td colSpan={columns}>
                    <span className={css({ display: "block", pl: "6" })}>
                      <Spinner />
                    </span>
                  </td>
                </tr>
              ) : company.members.length === 0 ? (
                <tr>
                  <td colSpan={columns}>
                    <span
                      className={css({
                        display: "block",
                        pl: "6",
                        color: "muted",
                      })}
                    >
                      Aucun collaborateur à afficher.
                    </span>
                  </td>
                </tr>
              ) : (
                company.members.map((member) => (
                  <MemberRow
                    key={member.id}
                    member={member}
                    companyId={company.id}
                    {...actions}
                  />
                ))
              ))}
          </React.Fragment>
        ))}
      </tbody>
    </Table>
  );
};

const CompanyRow: React.FC<{
  company: Company;
  canManage: boolean;
  onToggle: () => void;
}> = ({ company, canManage, onToggle }) => (
  // The button below has no handler: its click (mouse or keyboard) bubbles here.
  <tr
    onClick={onToggle}
    className={css({
      cursor: "pointer",
      bg: company.isExpanded ? "tint" : "transparent",
    })}
  >
    <td>
      <button
        type="button"
        aria-expanded={!!company.isExpanded}
        className={css({
          display: "flex",
          alignItems: "center",
          gap: "2.5",
          cursor: "pointer",
        })}
      >
        <span className={css({ color: "faint", flexShrink: 0 })}>
          {company.isExpanded ? (
            <ChevronDown size={15} />
          ) : (
            <ChevronRight size={15} />
          )}
        </span>
        {company.avatar_url ? (
          <ProfileCircle
            size="sm"
            avatarUrl={company.avatar_url}
            name={company.name}
          />
        ) : (
          <span
            aria-hidden="true"
            className={css({
              display: "grid",
              placeItems: "center",
              w: "8",
              h: "8",
              flexShrink: 0,
              borderRadius: "sm",
              bg: "surface2",
              color: "muted",
              boxShadow: "inset 0 0 0 1px {colors.line2}",
            })}
          >
            <Building2 size={15} />
          </span>
        )}
        <span className={names}>
          <span className={row}>
            <span
              className={css({
                color: "fg",
                fontWeight: "500",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              })}
            >
              {company.name}
            </span>
            {company.name === "Aegis AI" && <Badge tone="outline">Root</Badge>}
          </span>
          <span className={ellipsis} title={company.owner_email}>
            <span className={text.help}>{company.owner_email}</span>
          </span>
        </span>
      </button>
    </td>
    <td>
      {company.isExpanded && (
        <span className={row}>
          <span className={text.muted}>Collaborateurs</span>
          <Count>{company.members?.length || 0}</Count>
        </span>
      )}
    </td>
    {canManage && <td />}
    <td>
      <span className={identifier}>{company.id}</span>
    </td>
  </tr>
);

const MemberRow: React.FC<
  MemberActions & { member: User; companyId: string }
> = ({
  member,
  companyId,
  currentUserId,
  busyMemberId,
  canManage,
  onRoleChange,
  onActiveChange,
}) => {
  const isCurrentUser = member.id === currentUserId;
  const isActive = member.is_active !== false;
  const busy = busyMemberId === member.id;

  return (
    <tr>
      <td>
        <div
          className={css({
            display: "flex",
            alignItems: "center",
            gap: "2.5",
            pl: { base: "3", sm: "6" },
          })}
        >
          <ProfileCircle
            size="sm"
            avatarUrl={member.avatar_url}
            name={member.name || member.email}
          />
          <div className={names}>
            <span
              className={css({
                color: isActive ? "fg" : "muted",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              })}
              title={member.name}
            >
              {member.name || "Utilisateur sans nom"}
            </span>
            {member.email && (
              <span className={ellipsis} title={member.email}>
                <span className={text.help}>{member.email}</span>
              </span>
            )}
          </div>
        </div>
      </td>
      <td>
        <div className={row}>
          <RoleBadge role={member.role} showIcon={false} />
          {!isActive && <Badge tone="critical">Désactivé</Badge>}
        </div>
      </td>
      {canManage && (
        <td>
          <div className={row}>
            <Select
              aria-label={`Modifier le rôle de ${member.name}`}
              value={member.role}
              disabled={busy || isCurrentUser || !isActive}
              onChange={(event) =>
                onRoleChange(companyId, member.id, event.target.value)
              }
              className={css({ w: "140px", flexShrink: 0 })}
            >
              <option value="viewer">Lecteur</option>
              <option value="operateur">Opérateur</option>
              <option value="owner">Propriétaire</option>
            </Select>
            {!isCurrentUser && (
              <Button
                variant="ghost"
                icon
                disabled={busy}
                title={
                  isActive
                    ? "Désactiver le collaborateur"
                    : "Réactiver le collaborateur"
                }
                aria-label={`${isActive ? "Désactiver" : "Réactiver"} ${
                  member.name || member.email
                }`}
                onClick={() => onActiveChange(companyId, member.id, !isActive)}
              >
                {busy ? <Spinner /> : isActive ? <UserX /> : <CheckCircle2 />}
              </Button>
            )}
          </div>
        </td>
      )}
      <td>
        <div className={row}>
          <code className={identifier}>{member.id}</code>
          <Button
            variant="ghost"
            size="sm"
            icon
            title="Copier l'ID"
            aria-label={`Copier l'ID de ${member.name || member.email}`}
            onClick={() => navigator.clipboard.writeText(member.id)}
          >
            <Copy />
          </Button>
        </div>
      </td>
    </tr>
  );
};
