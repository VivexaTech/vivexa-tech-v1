import type { ReactNode } from "react";
import EmployeePhoto from "../EmployeePhoto";
import { LinkedInLink } from "../LinkedInLink";
import Reveal from "../Reveal";
import {
  displayName,
  formatTeamDate,
  type PublicEmployee,
} from "../../../lib/employees";

const COMPANY_LINKEDIN = "https://www.linkedin.com/company/vivexa-tech";

function employeeLinkedIn(employee: PublicEmployee, name: string) {
  const href = employee.linkedin || COMPANY_LINKEDIN;
  return {
    href,
    label:
      href === COMPANY_LINKEDIN
        ? `${name} — Vivexa Tech on LinkedIn`
        : `${name} on LinkedIn`,
  };
}

function IdPill({
  id,
  tone = "light",
  compact = false,
}: {
  id: string;
  tone?: "light" | "dark";
  compact?: boolean;
}) {
  const sizeClass = compact
    ? "rounded-md px-2 py-0.5 text-[11px]"
    : "rounded-full px-3 py-1 text-xs";

  return (
    <span
      className={`inline-flex font-mono font-medium tracking-wide ${sizeClass} ${
        tone === "dark"
          ? "bg-white/10 text-white/70"
          : "bg-background text-muted"
      }`}
    >
      ID {id}
    </span>
  );
}

function PhotoFrame({
  employee,
  aspect,
  priority = false,
  className = "",
}: {
  employee: PublicEmployee;
  aspect: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden bg-[#dfe6ea] ${aspect} ${className}`}
    >
      <EmployeePhoto
        src={employee.profilePhoto}
        name={displayName(employee.name)}
        priority={priority}
        className="h-full w-full motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out motion-safe:group-hover:scale-[1.04]"
      />
    </div>
  );
}

export function FounderFeature({ employee }: { employee: PublicEmployee }) {
  const name = displayName(employee.name);

  return (
    <Reveal className="group relative overflow-hidden rounded-[1.75rem] bg-navy-deep text-white md:rounded-[2.25rem]">
      <div
        className="pointer-events-none absolute -right-16 top-0 h-72 w-72 rounded-full bg-accent/15 blur-[90px]"
        aria-hidden="true"
      />
      <div className="relative grid items-center gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)] lg:gap-14 lg:p-12">
        <PhotoFrame
          employee={employee}
          aspect="aspect-[3/4]"
          priority
          className="rounded-[1.35rem] shadow-[0_30px_60px_-28px_rgba(0,0,0,0.55)]"
        />
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">
            Founder & CEO
          </p>
          <h2 className="mt-4 font-heading text-3xl font-semibold tracking-tight sm:text-5xl md:text-[3.4rem]">
            {name}
          </h2>
          <p className="mt-3 text-lg text-white/70">
            {employee.designation || "Founder & CEO"}
          </p>
          <p className="mt-3 text-lg text-white/70">
          Vivek Singh is the founder of Vivexa Tech, established to help local businesses grow through end-to-end digital solutions. He is passionate about creating modern digital experiences while also empowering students through internships and future-ready skills.
          </p>
          <div className="mt-6">
            <IdPill id={employee.employeeId} tone="dark" />
          </div>
          <div className="mt-8">
            <LinkedInLink
              {...employeeLinkedIn(employee, name)}
              tone="dark"
            />
          </div>
        </div>
      </div>
    </Reveal>
  );
}

function CompactEmployeeCard({
  employee,
  eyebrow,
  statusBadge,
  fallbackDesignation = "",
  extraMeta,
}: {
  employee: PublicEmployee;
  eyebrow?: string;
  statusBadge?: { label: string; active: boolean };
  fallbackDesignation?: string;
  extraMeta?: ReactNode;
}) {
  const name = displayName(employee.name);
  const designation = employee.designation || fallbackDesignation;

  return (
    <article className="flex h-full flex-row items-start gap-3.5 rounded-2xl border border-ink/8 bg-white p-3.5 shadow-[0_1px_3px_rgba(10,22,40,0.04)] transition-colors duration-150 hover:border-ink/16 sm:flex-col sm:items-stretch sm:gap-0">
      <div className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-xl bg-[#dfe6ea] sm:aspect-square sm:w-full">
        <EmployeePhoto
          src={employee.profilePhoto}
          name={name}
          className="h-full w-full"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col self-stretch sm:pt-3.5">
        {eyebrow ? (
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent-strong">
            {eyebrow}
          </p>
        ) : null}
        {statusBadge ? (
          <span
            className={`mb-1.5 inline-flex w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
              statusBadge.active
                ? "bg-accent/12 text-accent-strong"
                : "bg-ink/6 text-muted"
            }`}
          >
            {statusBadge.label}
          </span>
        ) : null}
        <h3 className="font-heading text-[15px] font-semibold leading-snug tracking-tight text-ink sm:text-base">
          {name}
        </h3>
        {designation ? (
          <p className="mt-0.5 text-xs leading-snug text-muted sm:text-[13px]">
            {designation}
          </p>
        ) : null}
        {extraMeta}
        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/6 pt-2.5">
            <IdPill id={employee.employeeId} compact />
            <LinkedInLink {...employeeLinkedIn(employee, name)} size="compact" />
          </div>
        </div>
      </div>
    </article>
  );
}

export function LeadershipCard({
  employee,
}: {
  employee: PublicEmployee;
  index?: number;
}) {
  return (
    <CompactEmployeeCard
      employee={employee}
      eyebrow="Department Head"
    />
  );
}

export function ExecutiveCard({
  employee,
}: {
  employee: PublicEmployee;
  index?: number;
}) {
  return <CompactEmployeeCard employee={employee} />;
}

export function MemberCard({
  employee,
}: {
  employee: PublicEmployee;
  index?: number;
}) {
  return (
    <CompactEmployeeCard
      employee={employee}
      fallbackDesignation="Team member"
    />
  );
}

export function InternCard({
  employee,
}: {
  employee: PublicEmployee;
  index?: number;
}) {
  const joined = formatTeamDate(employee.joinedDate);
  const ended = formatTeamDate(employee.endDate);
  const isActive = employee.status === "Active";

  return (
    <CompactEmployeeCard
      employee={employee}
      statusBadge={{
        label: isActive ? "Active intern" : "Internship completed",
        active: isActive,
      }}
      fallbackDesignation="Intern"
      extraMeta={
        joined || !isActive ? (
          <div className="mt-2 space-y-0.5 text-[11px] leading-snug text-muted">
            {joined ? <p>Joined: {joined}</p> : null}
            {!isActive ? (
              <p>
                {ended
                  ? `Internship Ended: ${ended}`
                  : "Internship Completed"}
              </p>
            ) : null}
          </div>
        ) : null
      }
    />
  );
}
