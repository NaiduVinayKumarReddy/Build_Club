"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  RotateCcw,
  Shield,
  Trash2,
  Upload,
  User,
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
  status: string;
  created_at: string;
}

interface ProfileApplicationSummary {
  id: string;
  primary_track: string;
  status: string;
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
}: {
  initialProfile: MemberSessionUser;
  registrations: ProfileRegistrationSummary[];
  application: ProfileApplicationSummary | null;
}) {
  const { refresh } = useAuth();
  const [profile, setProfile] = useState<MemberSessionUser>(initialProfile);

  const [nickname, setNickname] = useState(initialProfile.nickname ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(initialProfile.linkedinUrl ?? "");
  const [rollNumber, setRollNumber] = useState(initialProfile.rollNumber ?? "");
  const [branch, setBranch] = useState(initialProfile.branch ?? "CSE");
  const [yearOfStudy, setYearOfStudy] = useState(initialProfile.yearOfStudy ?? "");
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
          nickname,
          linkedinUrl,
          rollNumber,
          branch,
          yearOfStudy,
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
        text: "Profile updated. Your nickname/alias and details are live.",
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
      setMessage({ type: "success", text: "Reverted to your Google account photo." });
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

  const displayHandle = profile.nickname || profile.name;

  return (
    <div className="flex flex-col gap-8">
      {message && (
        <div
          role={message.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2.5 rounded-xl border p-4 text-sm font-medium ${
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
        {/* Left Column: Avatar, Identity Preview & Resume */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-center gap-4">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border-strong bg-surface-secondary">
                {profile.picture ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.picture}
                    alt={`${displayHandle} avatar`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-8 w-8 text-text-muted" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate font-display text-xl font-bold text-text-primary">
                    {displayHandle}
                  </h2>
                  <Badge variant={profile.role !== "member" ? "success" : "secondary"} mono>
                    {profile.role}
                  </Badge>
                </div>
                {profile.nickname && (
                  <p className="truncate text-xs text-text-secondary">
                    Google Name: {profile.name}
                  </p>
                )}
                <p className="truncate font-mono text-[11px] text-text-muted">{profile.email}</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
              <input
                ref={avatarInputRef}
                type="file"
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
                  variant="secondary"
                  size="sm"
                  disabled={uploadingAvatar}
                  onClick={handleRevertGooglePicture}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Use Google Photo</span>
                </Button>
              )}
            </div>
            <p className="mt-2 font-mono text-[11px] text-text-muted">
              Initial avatar is synced from your Google account. Custom upload supports PNG, JPG,
              or WEBP up to 2 MB.
            </p>

            {profile.role !== "member" && (
              <div className="mt-4 border-t border-border pt-4">
                <Link
                  href="/admin/dashboard"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-on-accent transition-colors hover:bg-accent-hover"
                >
                  <Shield className="h-4 w-4" aria-hidden="true" />
                  <span>Open Admin CMS Console</span>
                </Link>
              </div>
            )}
          </div>

          {/* Resume Upload Card */}
          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                <h3 className="font-display text-lg font-bold text-text-primary">Resume</h3>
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
              <div className="mt-4 rounded-xl border border-border bg-surface-secondary p-3.5">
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
                    className="inline-flex items-center gap-1.5 rounded border border-border-strong bg-surface px-3 py-1.5 font-mono text-[11px] font-semibold text-text-primary hover:border-accent"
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

        {/* Right Column: Custom Nickname, LinkedIn, Academic Info & Activity */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          <form
            onSubmit={handleSaveProfile}
            className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-6"
            noValidate
          >
            <div className="border-b border-border pb-3">
              <span className="font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
                MEMBER PROFILE SETTINGS
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold text-text-primary">
                Nickname, Academic Details &amp; Links
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FieldWrapper
                label="Custom Nickname / Alias"
                htmlFor="profile-nickname"
                hint="Shown in the website header and used as your BUILD CLUB call sign."
                error={fieldErrors.nickname}
              >
                <input
                  id="profile-nickname"
                  type="text"
                  maxLength={32}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="e.g. Sparky, RoverLead, RoboVinay"
                  className={inputBaseClass}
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FieldWrapper
                label="Roll Number"
                htmlFor="profile-roll"
                error={fieldErrors.rollNumber}
              >
                <input
                  id="profile-roll"
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. 23PA1A0501"
                  className={inputBaseClass}
                />
              </FieldWrapper>

              <FieldWrapper label="Branch" htmlFor="profile-branch" error={fieldErrors.branch}>
                <select
                  id="profile-branch"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="">Select branch</option>
                  <option value="CSE">CSE</option>
                  <option value="ECE">ECE</option>
                  <option value="EEE">EEE</option>
                  <option value="IT">IT</option>
                  <option value="MECH">MECH</option>
                  <option value="CIVIL">CIVIL</option>
                  <option value="AI&DS">AI &amp; DS</option>
                  <option value="AIML">AI &amp; ML</option>
                  <option value="CSBS">CSBS</option>
                </select>
              </FieldWrapper>

              <FieldWrapper
                label="Year of Study"
                htmlFor="profile-year"
                error={fieldErrors.yearOfStudy}
              >
                <select
                  id="profile-year"
                  value={yearOfStudy}
                  onChange={(e) => setYearOfStudy(e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="">Select year</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                </select>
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
            <div className="rounded-2xl border border-border bg-surface p-5">
              <h3 className="font-display text-lg font-bold text-text-primary">
                Event Registrations
              </h3>
              {registrations.length === 0 ? (
                <p className="mt-2 text-sm text-text-secondary">
                  No event registrations yet.{" "}
                  <Link href="/events" className="text-accent-text underline">
                    Browse Events
                  </Link>
                </p>
              ) : (
                <div className="mt-3 flex flex-col gap-2.5">
                  {registrations.map((reg) => (
                    <div
                      key={reg.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-secondary px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-text-primary">
                          {reg.event_title}
                        </p>
                        <p className="font-mono text-[10px] text-text-muted">
                          {formatDateShort(reg.created_at)}
                        </p>
                      </div>
                      <Badge
                        variant={reg.status === "confirmed" ? "success" : "warning"}
                        mono
                      >
                        {reg.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5">
              <h3 className="font-display text-lg font-bold text-text-primary">
                Membership Application
              </h3>
              {!application ? (
                <p className="mt-2 text-sm text-text-secondary">
                  You haven&apos;t applied to join yet.{" "}
                  <Link href="/join" className="text-accent-text underline">
                    Apply Now
                  </Link>
                </p>
              ) : (
                <div className="mt-3 rounded-xl border border-border bg-surface-secondary p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-text-primary">
                      {application.primary_track}
                    </span>
                    <Badge
                      variant={application.status === "accepted" ? "success" : "secondary"}
                      mono
                    >
                      {application.status}
                    </Badge>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-text-muted">
                    Submitted {formatDateShort(application.created_at)} · ID {application.id}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
