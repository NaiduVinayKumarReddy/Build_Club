"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Shield,
  Trash2,
  Upload,
  User,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FieldWrapper, inputBaseClass } from "@/components/ui/FormField";
import type { MemberSessionUser } from "@/lib/auth/member-jwt";
import { formatDateShort } from "@/lib/utilities/cn";

interface ProfileRegistrationSummary {
  id: string;
  event_id: string;
  event_title: string;
  event_slug: string | null;
  status: string;
  created_at: string;
}

interface ProfileApplicationSummary {
  id: string;
  primary_track: string;
  status: string;
  reviewer_notes?: string | null;
  created_at: string;
}

function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ProfileClient({
  initialProfile,
  registrations,
  application,
  membershipOpen = true,
}: {
  initialProfile: MemberSessionUser;
  registrations: ProfileRegistrationSummary[];
  application: ProfileApplicationSummary | null;
  membershipOpen?: boolean;
}) {
  const { refresh } = useAuth();
  const [profile, setProfile] = useState<MemberSessionUser>(initialProfile);

  const [linkedinUrl, setLinkedinUrl] = useState(initialProfile.linkedinUrl ?? "");
  const [bio, setBio] = useState(initialProfile.bio ?? "");

  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const resumeInputRef = useRef<HTMLInputElement>(null);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setFieldErrors({});

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          linkedinUrl,
          bio,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: json.error || "Could not save profile." });
        if (json.fieldErrors) setFieldErrors(json.fieldErrors);
        return;
      }
      if (json.profile) {
        setProfile(json.profile);
      }
      await refresh();
      setMessage({
        type: "success",
        text: "Profile updated.",
      });
    } catch {
      setMessage({ type: "error", text: "Network error while saving profile." });
    } finally {
      setSaving(false);
    }
  }

  async function handleUpload(kind: "avatar" | "resume", file: File) {
    if (kind === "avatar") setUploadingAvatar(true);
    else setUploadingResume(true);
    setMessage(null);

    try {
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("file", file);

      const res = await fetch("/api/profile/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: json.error || "Upload failed." });
        return;
      }
      if (json.profile) setProfile(json.profile);
      await refresh();
      setMessage({
        type: "success",
        text:
          kind === "avatar"
            ? "Custom profile picture uploaded."
            : "Resume uploaded securely to your profile.",
      });
    } catch {
      setMessage({ type: "error", text: "Network error during upload." });
    } finally {
      if (kind === "avatar") setUploadingAvatar(false);
      else setUploadingResume(false);
    }
  }

  async function handleRevertGooglePicture() {
    setUploadingAvatar(true);
    setMessage(null);
    try {
      const res = await fetch("/api/profile/upload?kind=avatar", {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: json.error || "Could not reset picture." });
        return;
      }
      if (json.profile) setProfile(json.profile);
      await refresh();
      setMessage({
        type: "success",
        text: "Custom photo removed. Restored your Google default profile picture.",
      });
    } catch {
      setMessage({ type: "error", text: "Network error while reverting photo." });
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleDeleteResume() {
    setUploadingResume(true);
    setMessage(null);
    try {
      const res = await fetch("/api/profile/upload?kind=resume", {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: json.error || "Could not delete resume." });
        return;
      }
      if (json.profile) setProfile(json.profile);
      await refresh();
      setMessage({ type: "success", text: "Resume removed from your profile." });
    } catch {
      setMessage({ type: "error", text: "Network error while deleting resume." });
    } finally {
      setUploadingResume(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      {message && (
        <div
          role={message.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2.5 rounded-md border p-4 text-sm font-medium ${
            message.type === "success"
              ? "border-status-success bg-surface text-status-success"
              : "border-status-error bg-surface text-status-error"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Avatar, Identity & Resume */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          <div className="rounded-md border border-border bg-surface p-6">
            <div className="flex items-center gap-4">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border-strong bg-surface-secondary">
                {profile.picture ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.picture}
                    alt={`${profile.name} avatar`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-8 w-8 text-text-muted" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate font-display text-xl font-semibold text-text-primary">
                    {profile.name}
                  </h2>
                  <Badge variant={profile.role !== "member" ? "success" : "secondary"} mono>
                    {profile.role}
                  </Badge>
                </div>
                <p className="mt-0.5 font-mono text-xs font-bold text-accent-text">
                  Roll No: {profile.rollNumber}
                </p>
                <p className="truncate font-mono text-[11px] text-text-muted">{profile.email}</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
              <input
                ref={avatarInputRef}
                type="file"
                aria-label="Upload custom photo"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUpload("avatar", f);
                  e.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
              >
                {uploadingAvatar ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>Upload Custom Photo</span>
              </Button>
              {profile.customPictureFileId && (
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={uploadingAvatar}
                  onClick={handleRevertGooglePicture}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove Photo</span>
                </Button>
              )}
            </div>
            <p className="mt-2 font-mono text-[11px] text-text-muted">
              {profile.customPictureFileId
                ? "Using your custom profile photo. Remove it anytime to restore your Google account picture."
                : "Synced with your Google account default photo. Custom upload supports PNG, JPG, or WEBP up to 2 MB."}
            </p>

            {profile.role !== "member" && (
              <div className="mt-4 border-t border-border pt-4">
                <Link
                  href="/admin/dashboard"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 font-label text-label-lg text-on-accent transition-colors hover:bg-accent-hover"
                >
                  <Shield className="h-4 w-4" aria-hidden="true" />
                  <span>Open Admin CMS Console</span>
                </Link>
              </div>
            )}
          </div>

          {/* Resume Upload Card */}
          <div className="rounded-md border border-border bg-surface p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                <h3 className="font-display text-lg font-semibold text-text-primary">Resume</h3>
              </div>
              <Badge variant={profile.resumeFileId ? "success" : "neutral"} mono>
                {profile.resumeFileId ? "uploaded" : "missing"}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-text-secondary">
              Upload your PDF, DOC, or DOCX resume (max 5 MB). Accessible to you and authorized
              BUILD CLUB coordinators in the CMS.
            </p>

            {profile.resumeFileId && (
              <div className="mt-4 rounded-md border border-border bg-surface-secondary p-3.5">
                <p className="truncate text-sm font-semibold text-text-primary">
                  {profile.resumeFileName}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-text-muted">
                  {formatBytes(profile.resumeSizeBytes)}
                  {profile.resumeUpdatedAt
                    ? ` · Updated ${formatDateShort(profile.resumeUpdatedAt)}`
                    : ""}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={`/api/profile/files/${profile.resumeFileId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded border border-border-strong bg-surface px-3 py-1.5 font-label text-label-lg text-text-primary hover:border-accent"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>View / Download</span>
                  </a>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    disabled={uploadingResume}
                    onClick={handleDeleteResume}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </Button>
                </div>
              </div>
            )}

            <div className="mt-4">
              <input
                ref={resumeInputRef}
                type="file"
                aria-label="Upload resume"
                accept=".pdf,.doc,.docx,application/pdf"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUpload("resume", f);
                  e.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={uploadingResume}
                onClick={() => resumeInputRef.current?.click()}
              >
                {uploadingResume ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>{profile.resumeFileId ? "Replace Resume" : "Upload Resume"}</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Right Column: LinkedIn, Bio & Activity */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          <form
            onSubmit={handleSaveProfile}
            className="flex flex-col gap-5 rounded-md border border-border bg-surface p-6"
            noValidate
          >
            <div className="border-b border-border pb-3">
              <span className="font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
                MEMBER PROFILE SETTINGS
              </span>
              <h2 className="mt-1 font-display text-2xl font-semibold text-text-primary">
                LinkedIn Profile &amp; Workshop Bio
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FieldWrapper
                label="College Roll Number"
                htmlFor="profile-roll-readonly"
                hint="Fetched automatically from your @vishnu.edu.in email."
              >
                <input
                  id="profile-roll-readonly"
                  type="text"
                  readOnly
                  value={profile.rollNumber}
                  className={`${inputBaseClass} font-mono font-semibold opacity-80`}
                />
              </FieldWrapper>

              <FieldWrapper
                label="LinkedIn Profile URL"
                htmlFor="profile-linkedin"
                hint="Full https://linkedin.com/in/... URL"
                error={fieldErrors.linkedinUrl}
              >
                <input
                  id="profile-linkedin"
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://www.linkedin.com/in/your-handle"
                  className={inputBaseClass}
                />
              </FieldWrapper>
            </div>

            <FieldWrapper
              label="Short Workshop Bio"
              htmlFor="profile-bio"
              hint="What do you like building or learning in the lab?"
              error={fieldErrors.bio}
            >
              <textarea
                id="profile-bio"
                rows={3}
                maxLength={400}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Embedded systems, KiCad PCBs, ROS2, full-stack TypeScript..."
                className={inputBaseClass}
              />
            </FieldWrapper>

            <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
              <span className="font-mono text-[11px] text-text-muted">
                Signed in as {profile.name} ({profile.email})
              </span>
              <Button type="submit" variant="primary" size="md" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Profile</span>
                )}
              </Button>
            </div>
          </form>

          {/* User's Club Activity */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-md border border-border bg-surface p-5 sm:p-6">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                    <h3 className="font-display text-lg font-semibold text-text-primary">
                      Event Registrations
                    </h3>
                  </div>
                  <Badge variant={registrations.length > 0 ? "secondary" : "neutral"} mono>
                    {registrations.length} {registrations.length === 1 ? "event" : "events"}
                  </Badge>
                </div>

                {registrations.length === 0 ? (
                  <div className="mt-4 rounded-md border border-dashed border-border-strong bg-surface-secondary p-4">
                    <p className="text-sm text-text-secondary">
                      You have not registered for any upcoming workshops or events yet.
                    </p>
                    <Link
                      href="/events"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3.5 py-2 font-label text-label-lg text-accent-text transition-colors hover:border-accent"
                    >
                      <span>Browse Events</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-col gap-2.5">
                    {registrations.map((reg) => (
                      <div
                        key={reg.id}
                        className="flex items-center justify-between gap-2 rounded-md border border-border bg-surface-secondary px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          {reg.event_slug ? (
                            <Link
                              href={`/events/${reg.event_slug}`}
                              className="block truncate text-sm font-semibold text-text-primary hover:text-accent-text hover:underline"
                            >
                              {reg.event_title}
                            </Link>
                          ) : (
                            <p className="truncate text-sm font-semibold text-text-primary">
                              {reg.event_title}
                            </p>
                          )}
                          <p className="font-mono text-[10px] text-text-muted">
                            Updated {formatDateShort(reg.created_at)}
                          </p>
                        </div>
                        <Badge
                          variant={
                            reg.status === "confirmed"
                              ? "success"
                              : reg.status === "cancelled"
                              ? "error"
                              : "warning"
                          }
                          mono
                        >
                          {reg.status === "pending" ? "pending review" : reg.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-md border border-border bg-surface p-5 sm:p-6">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <UserPlus className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                    <h3 className="font-display text-lg font-semibold text-text-primary">
                      Membership Application
                    </h3>
                  </div>
                  <Badge variant={membershipOpen ? "success" : "warning"} mono>
                    {membershipOpen ? "intake open" : "intake stopped"}
                  </Badge>
                </div>

                {!application ? (
                  <div className="mt-4 rounded-md border border-dashed border-border-strong bg-surface-secondary p-4">
                    {membershipOpen ? (
                      <>
                        <p className="text-sm text-text-secondary">
                          You haven&apos;t applied to become a BUILD CLUB member yet.
                        </p>
                        <Link
                          href="/join"
                          className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-2 font-label text-label-lg text-on-accent transition-colors hover:bg-accent-hover"
                        >
                          <span>Apply to Join</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </>
                    ) : (
                      <p className="text-sm text-text-secondary">
                        Membership intake is currently stopped by coordinators. Check back soon or explore open events.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 rounded-md border border-border bg-surface-secondary p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-text-primary">
                        {application.primary_track}
                      </span>
                      <Badge
                        variant={
                          application.status === "accepted"
                            ? "success"
                            : application.status === "declined"
                            ? "error"
                            : "warning"
                        }
                        mono
                      >
                        {application.status === "pending" ? "pending review" : application.status}
                      </Badge>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-text-muted">
                      Updated {formatDateShort(application.created_at)} · ID {application.id}
                    </p>
                    {application.reviewer_notes && (
                      <p className="mt-2 rounded-md border border-border bg-surface px-3 py-2 text-xs text-text-secondary">
                        Note: {application.reviewer_notes}
                      </p>
                    )}
                    <Link
                      href="/join"
                      className="mt-3 inline-flex items-center gap-1.5 font-label text-label-lg text-accent-text hover:underline"
                    >
                      <span>{membershipOpen ? "View / Update Application" : "View Status"}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
