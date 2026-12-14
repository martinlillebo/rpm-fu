# Two schools: a scoped exception to ADR 0001

**Status: Superseded/withdrawn (2026-12-14): mode removed.**

Amends ADR 0001. Two schools (二つの流派 *futatsu no ryūha*) is a separate mode that teaches where Fedora (dnf5, rpm 6) and AlmaLinux (dnf4, rpm 4) **differ**: dnf history format and options, `rpm -Kv` key fingerprint vs key ID, `rpm -qi` label width, dnf5 vs dnf4 command names. Sysadmins meet both, and the differences are what break scripts.

## Scope of the exception

- Only content in `src/content/schools.ts`, only in the Two schools mode. Normal Runs, Practice mode, Incidents and Diagnosis stay limited to the overlap.
- Every Challenge states what each distro shows (`fedora.shows`, `alma.shows`, optional exit codes). `checkSchools` proves each string appears on its distro **and not on the other**, and that the outputs differ at all. If a future image converges, the check (and the Drift alarm) fails instead of teaching a stale difference.
- The player always sees which distro printed what: after answering, both outputs are shown, labelled.
- Two schools records nothing in the Technique collection.

## Considered Options

- **Keep ADR 0001 absolute**: safest, but hides real knowledge a RHEL/Fedora admin needs.
- **Per-distro variants of normal Challenges**: rejected in ADR 0001; a mixed Run would blur which fact applies where.
