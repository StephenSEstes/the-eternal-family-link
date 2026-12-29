/* eslint-disable @next/next/no-img-element -- Private media URLs require the signed-in viewer. */
"use client";
import {sendCalendarMessage} from "@/lib/conversations/compose";
import {BranchHeader,type TopicActions,type Origin} from "./BranchControls";
import {Expressions} from "./Expressions";
import {master} from "./FeatureProgress";
import Link from "next/link";
import { setNavigationDay } from "@/lib/home/navigation-day";
import { startNavigation } from "@/lib/navigation-timing";

import { type CSSProperties, type ChangeEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { FamailinkChrome } from "@/components/FamailinkChrome";
import { PhotoMemories } from "./PhotoMemories";
import { useLifeSuggestion } from "./LifeSuggestion";
import { ShareSettings } from "./ShareSettings";
import { ShareThread, quoteText } from "./ShareThread";
import { ShareDialog, Icon, shortTime, initials } from "./ShareUI";
import { useShareUpdates } from "./useShareUpdates";
import "./share.css";
import { sendDirectUpload } from "@/lib/media/direct-upload.client";
import { AttachmentTray } from "@/components/AttachmentTray";
import { attachmentError, type Attachment } from "@/lib/media/attachment";
import { MAX_ATTACHMENTS } from "@/lib/media/album";
import { ActionFeedback } from "@/components/ActionFeedback";
import { GroupAccessControls } from "@/components/GroupAccessControls";

type SessionInfo = { username: string; personId: string };
type PersonOption = { personId: string; displayName: string };
type ConversationMember = { personId: string; displayName: string; groupDisplayName: string; role: string };
type ConversationCircle = {
  directTopic?:string;
  circleId: string;
  title: string;
  defaultTitle: string;
  description: string;
  lastActivityAt: string;
  unreadCount: number;
  canDelete: boolean;
  mutedUntil?: string;
  members: ConversationMember[];
};
type CircleConversation = {
  kind?:string; origin?:Origin;
  conversationId: string;
  circleId: string;
  title: string;
  lastActivityAt: string;
  unreadCount: number;
  memberLastReadAt?: string;
  updatedAt?: string;
  previewAuthorName: string;
  previewAuthorId: string;
  previewText: string;
  previewCreatedAt: string;
  previewMediaKind: string;
  previewThumbnailObjectKey: string;
  previewOriginalObjectKey: string;
  previewImageUrl: string;
  previewOriginalUrl: string;
};
type ConversationPostMedia = {
  mediaId: string;
  fileId: string;
  mediaKind: string;
  label: string;
  description: string;
  photoDate: string;
  sourceProvider: string;
  mimeType: string;
  fileName: string;
  fileSizeBytes: string;
  originalObjectKey: string;
  thumbnailObjectKey: string;
  previewUrl: string;
  originalUrl: string;
  taggedPeople: TaggedPerson[];
};
export type ConversationComment = { commentId: string; postId: string; authorPersonId: string; authorDisplayName: string; commentText: string; createdAt: string; updatedAt?:string };
export type ConversationPost = { postId: string; replyToPostId?:string; authorPersonId: string; authorDisplayName: string; caption: string; referenceOnly?:boolean; createdAt: string; updatedAt?:string; media: ConversationPostMedia | null; comments: ConversationComment[] };
type TaggedPerson = { personId: string; displayName: string };
type RelationshipOption = {
  key: string;
  label: string;
  personIds: string[];
  maternalPersonIds: string[];
  paternalPersonIds: string[];
  supportsSides: boolean;
};
type ConversationsClientProps = {
  session: SessionInfo;
  initialCircles: ConversationCircle[];
  initialCircleId: string;
  initialConversationId: string;
  sourcePost?:string;
  sourceReply?:string;
};
type GroupDirectory = {
  people: PersonOption[];
  relationshipOptions: RelationshipOption[];
};
const emptyDirectory: GroupDirectory = { people: [], relationshipOptions: [] };
type FamilySideFilter = "both" | "maternal" | "paternal";
type StatusState = { tone: "error" | "info"; message: string } | null;
type ThreadDisplayMember = { personId: string; displayName: string };
type MediaSource = "library" | "files" | "camera" | "record";
type ManagementDialog =
  | { kind: "group-name"; circle: ConversationCircle; value: string }
  | { kind: "conversation-name"; conversation: CircleConversation; value: string }
  | { kind: "delete-conversation"; conversation: CircleConversation };
type TagDialog = { postId:string; fileId:string };
type MemberColor = {
  chipBg: string;
  chipBorder: string;
  chipText: string;
  bubbleBg: string;
  bubbleBorder: string;
};

const MEMBER_COLORS: MemberColor[] = [
  { chipBg: "#FEF3C7", chipBorder: "#F59E0B", chipText: "#7C2D12", bubbleBg: "#FFFBEB", bubbleBorder: "#FCD34D" },
  { chipBg: "#DBEAFE", chipBorder: "#3B82F6", chipText: "#1E3A8A", bubbleBg: "#EFF6FF", bubbleBorder: "#93C5FD" },
  { chipBg: "#DCFCE7", chipBorder: "#22C55E", chipText: "#14532D", bubbleBg: "#F0FDF4", bubbleBorder: "#86EFAC" },
  { chipBg: "#FCE7F3", chipBorder: "#EC4899", chipText: "#831843", bubbleBg: "#FDF2F8", bubbleBorder: "#F9A8D4" },
  { chipBg: "#F3E8FF", chipBorder: "#A855F7", chipText: "#581C87", bubbleBg: "#FAF5FF", bubbleBorder: "#D8B4FE" },
  { chipBg: "#E0F2FE", chipBorder: "#06B6D4", chipText: "#164E63", bubbleBg: "#ECFEFF", bubbleBorder: "#67E8F9" },
  { chipBg: "#FEE2E2", chipBorder: "#EF4444", chipText: "#7F1D1D", bubbleBg: "#FEF2F2", bubbleBorder: "#FCA5A5" },
  { chipBg: "#E5E7EB", chipBorder: "#6B7280", chipText: "#111827", bubbleBg: "#F9FAFB", bubbleBorder: "#D1D5DB" },
];

const SUPPORTED_MEDIA_ACCEPT = "image/*,video/*,audio/*,application/pdf,text/*,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.rtf,.odt,.ods";

function detectMobileDevice() {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const userAgent = navigator.userAgent.toLowerCase();
  const mobileUserAgent = /android|iphone|ipad|ipod|iemobile|mobile/.test(userAgent);
  const coarsePointer = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
  const narrowViewport = typeof window.matchMedia === "function" && window.matchMedia("(max-width: 820px)").matches;
  return mobileUserAgent || (coarsePointer && narrowViewport);
}

function normalize(value?: string) {
  return String(value ?? "").trim();
}

function formatDate(value?: string) {
  const raw = normalize(value);
  if (!raw) return "";
  const parsed = Date.parse(raw);
  if (!Number.isFinite(parsed)) return raw;
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(parsed));
}

function getTimeValue(value?: string) {
  const parsed = Date.parse(normalize(value));
  return Number.isFinite(parsed) ? parsed : 0;
}

function uniqueIds(values: Iterable<string>) {
  return Array.from(new Set(Array.from(values).map(normalize).filter(Boolean)));
}

function personSignature(values: Iterable<string>) {
  return uniqueIds(values).sort((a, b) => a.localeCompare(b)).join("|");
}

function buildAutoGroupTitle(recipientIds: string[], peopleById: Map<string, PersonOption>) {
  const names = recipientIds.map((personId) => peopleById.get(personId)?.displayName || personId).filter(Boolean);
  if (names.length === 0) return "Family Group";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  if (names.length === 3) return `${names[0]}, ${names[1]}, ${names[2]}`;
  return `${names[0]}, ${names[1]} +${names.length - 2}`;
}

function optionPersonIds(option: RelationshipOption, side: FamilySideFilter) {
  if (side === "maternal" && option.supportsSides) return option.maternalPersonIds;
  if (side === "paternal" && option.supportsSides) return option.paternalPersonIds;
  return option.personIds;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
    credentials: "same-origin",
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) throw new Error(String(payload.error ?? `Request failed (${response.status}).`));
  return payload as T;
}

function unreadBadge(count: number) {
  if (count <= 0) return null;
  return <span className="chat-count conversation-unread">{count}</span>;
}

function buildShareUrl(circleId: string, conversationId: string) {
  const params = new URLSearchParams();
  if (circleId) params.set("circleId", circleId);
  if (circleId && conversationId) params.set("conversationId", conversationId);
  const query = params.toString();
  return query ? `/conversations?${query}` : "/conversations";
}

function memberChipStyle(color: MemberColor): CSSProperties {
  return {
    "--conversation-member-chip-bg": color.chipBg,
    "--conversation-member-chip-border": color.chipBorder,
    "--conversation-member-chip-text": color.chipText,
  } as CSSProperties;
}

export function ConversationsClient({
  session,
  initialCircles,
  initialCircleId: requestedCircleId,
  initialConversationId: requestedConversationId,
  sourcePost,sourceReply,
}: ConversationsClientProps) {
  const startCircleId = initialCircles.some((circle) => circle.circleId === requestedCircleId) ? requestedCircleId : "";
  const startConversationId = startCircleId ? requestedConversationId : "";
  const [circles, setCircles] = useState(initialCircles);
  const [selectedCircleId, setSelectedCircleId] = useState(startCircleId);
  const [conversations, setConversations] = useState<CircleConversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState(startConversationId);
  const [threadRefresh, setThreadRefresh] = useState(0);
  const [listRefresh, setListRefresh] = useState(0);
  const [posts, setPosts] = useState<ConversationPost[]>([]);
  const [status, setStatus] = useState<StatusState>(null);
  const [busy, setBusy] = useState(false);
  const actionLock = useRef(false);
  const [pendingAction, setPendingAction] = useState("");
  const [loadingConversations, setLoadingConversations] = useState(Boolean(startCircleId));
  const [loadingPosts, setLoadingPosts] = useState(Boolean(startConversationId));
  const [loadedCircleId, setLoadedCircleId] = useState("");
  const [loadedThreadId, setLoadedThreadId] = useState("");
  const [older,setOlder] = useState("");
  const [paging,setPaging] = useState(false);
  const historyGeneration = useRef(0);
  const [newTopicOpen, setNewTopicOpen] = useState(false);
  const [newConversationTitle, setNewConversationTitle] = useState("");
  const [initialMessage, setInitialMessage] = useState("");
  const [menu,setMenu]=useState<"settings"|"options"|"access"|"topics"|null>(null);
  const [memberGroup,setMemberGroup]=useState("");
  const life=useLifeSuggestion(session.personId);
  const [drafts,setDrafts]=useState<Record<string,string>>({});
  const [replies,setReplies]=useState<Record<string,string>>({});
  const postDraft=drafts[selectedConversationId] ?? "";
  const sendKeys=useRef(new Map<string,{signature:string;id:string}>());
  const [confirmReply,setConfirmReply]=useState<{topic:string;post:string;message:string;audience:string}|null>(null);
  const [focus,setFocus]=useState<Origin>();
  const audiences=useRef(new Map<string,string>());
  const swipe=useRef<{x:number;y:number}|null>(null);
  function sendFields(text:string,post=""){
    const recipients=memberList.map(m=>m.personId);
    const signature=JSON.stringify([text,post,recipients]);
    let record=sendKeys.current.get(selectedConversationId);
    if(!record||record.signature!==signature){
      record={signature,id:crypto.randomUUID()};
      sendKeys.current.set(selectedConversationId,record);
    }
    return {requestId:record.id,viewer:session.personId,recipients};
  }
  const replyId=replies[selectedConversationId] ?? "";
  const setPostDraft=(text:string)=>setDrafts(current=>({...current,[selectedConversationId]:text}));
  const setReplyId=(id:string)=>setReplies(current=>({...current,[selectedConversationId]:id}));
  const [pendingFiles,setPendingFiles] = useState<Record<string,Attachment[]>>({});
  const attachments=pendingFiles[selectedConversationId] ?? [];
  function setAttachments(next:Attachment[] | ((items:Attachment[])=>Attachment[])) {
    setPendingFiles(previous=>({...previous,[selectedConversationId]:typeof next==="function"?next(previous[selectedConversationId]??[]):next}));
  }
  const [composerOpen, setComposerOpen] = useState(false);
  const [directory, setDirectory] = useState<GroupDirectory | null>(null);
  const [directoryFailed, setDirectoryFailed] = useState(false);
  const [retryDirectory, setRetryDirectory] = useState(0);
  const [composerRecipientIds, setComposerRecipientIds] = useState<string[]>([]);
  const [expanding,setExpanding]=useState<string[]>([]);
  const [directOpen,setDirectOpen]=useState(false);
  const [privateText,setPrivateText]=useState("");
  const directRetry=useRef({key:"",id:""});
  const [composerSearch, setComposerSearch] = useState("");
  const [composerGroupTitle, setComposerGroupTitle] = useState("");
  const [composerDescription, setComposerDescription] = useState("");
  const [composerAdvancedOpen, setComposerAdvancedOpen] = useState(false);
  const [composerSideFilter, setComposerSideFilter] = useState<FamilySideFilter>("both");
  const [managementDialog, setManagementDialog] = useState<ManagementDialog | null>(null);
  const [tagDialog, setTagDialog] = useState<TagDialog | null>(null);
  const [isMobileDevice, setIsMobileDevice] = useState(false);
  const [localTimeReady, setLocalTimeReady] = useState(false);
  const [mediaSourceMenuOpen, setMediaSourceMenuOpen] = useState(false);
  const filePickerRef = useRef<HTMLInputElement | null>(null);
  const libraryPickerRef = useRef<HTMLInputElement | null>(null);
  const cameraPickerRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<HTMLInputElement | null>(null);
  const uploadGeneration = useRef(0);

  const { people, relationshipOptions } = directory ?? emptyDirectory;
  const peopleById = useMemo(() => new Map(people.map((person) => [person.personId, person])), [people]);
  const selectedCircle = useMemo(() => circles.find((circle) => circle.circleId === selectedCircleId) ?? null, [circles, selectedCircleId]);
  // Active members already have names. Only older posts by members who have left may need a lookup.
  const missingName = useMemo(() => {
    if (!selectedCircle) return false;
    const named = new Set(selectedCircle.members.filter(m => normalize(m.displayName)).map(m => m.personId));
    const missing = (author: { authorPersonId?: string; authorDisplayName?: string }) =>
      !!author.authorPersonId && !normalize(author.authorDisplayName) && !named.has(author.authorPersonId);
    return posts.some(post => missing(post) || post.comments.some(missing));
  }, [posts, selectedCircle]);
  const needsDirectory = composerOpen || directOpen || missingName;
  useEffect(() => {
    if (!needsDirectory || directory) return;
    const controller = new AbortController();
    setDirectoryFailed(false);
    void fetchJson<GroupDirectory>("/api/conversations/directory", { signal: controller.signal })
      .then(result => {
        if (!Array.isArray(result.people) || !Array.isArray(result.relationshipOptions)) throw new Error("invalid_directory");
        if (!controller.signal.aborted) setDirectory(result);
      })
      .catch(() => { if (!controller.signal.aborted) setDirectoryFailed(true); });
    return () => controller.abort();
  }, [needsDirectory, directory, retryDirectory]);
  const selectedConversation = useMemo(() => conversations.find((conversation) => conversation.conversationId === selectedConversationId) ?? null, [conversations, selectedConversationId]);
  const activeThreadId = selectedConversation?.circleId === selectedCircleId ? selectedConversation.conversationId : "";
  const activeGroupUnread = activeThreadId ? conversations.reduce((sum, thread) => sum + thread.unreadCount, 0) : null;
  const threadMembers = useMemo(() => {
    const next: ThreadDisplayMember[] = [];
    const seen = new Set<string>();
    const addMember = (personId?: string, displayName?: string) => {
      const normalizedPersonId = normalize(personId);
      if (!normalizedPersonId || seen.has(normalizedPersonId)) return;
      seen.add(normalizedPersonId);
      next.push({
        personId: normalizedPersonId,
        displayName: normalize(displayName) || peopleById.get(normalizedPersonId)?.displayName || normalizedPersonId,
      });
    };
    selectedCircle?.members.forEach((member) => addMember(member.personId, member.displayName));
    posts.forEach((post) => {
      addMember(post.authorPersonId, post.authorDisplayName);
      post.comments.forEach((comment) => addMember(comment.authorPersonId, comment.authorDisplayName));
    });
    return next;
  }, [peopleById, posts, selectedCircle]);
  const currentView = selectedConversationId ? "thread" : selectedCircleId ? "conversations" : "groups";
  const sortedCircles = useMemo(
    () => [...circles].sort((left, right) => getTimeValue(right.lastActivityAt) - getTimeValue(left.lastActivityAt)),
    [circles],
  );
  const sortedConversations = useMemo(
    () => [...conversations].sort((left, right) => getTimeValue(right.lastActivityAt) - getTimeValue(left.lastActivityAt)),
    [conversations],
  );
  const composerRecipients = useMemo(() => composerRecipientIds.map((personId) => peopleById.get(personId)).filter((person): person is PersonOption => Boolean(person)), [composerRecipientIds, peopleById]);
  const composerAutoGroupTitle = useMemo(() => buildAutoGroupTitle(composerRecipientIds, peopleById), [composerRecipientIds, peopleById]);
  const composerGroupMatch = useMemo(() => {
    if (!composerRecipientIds.length) return null;
    const signature = personSignature([session.personId, ...composerRecipientIds]);
    return circles.find((circle) => personSignature(circle.members.map((member) => member.personId)) === signature) ?? null;
  }, [circles, composerRecipientIds, session.personId]);
  const hasComposerSearch = Boolean(normalize(composerSearch));
  const filteredPeople = useMemo(() => {
    const query = normalize(composerSearch).toLowerCase();
    if (!query) return [];
    return people
      .filter((person) => person.personId !== session.personId)
      .filter((person) => person.displayName.toLowerCase().includes(query) || person.personId.toLowerCase().includes(query))
      .slice(0, 48);
  }, [composerSearch, people, session.personId]);
  const relationshipPills = useMemo(() => relationshipOptions.map((option) => ({
    ...option,
    applicablePersonIds: uniqueIds(optionPersonIds(option, composerSideFilter).filter((personId) => personId !== session.personId)),
  })), [composerSideFilter, relationshipOptions, session.personId]);
  const canCreateGroup = composerRecipientIds.length > expanding.length;
  const canSendPost = Boolean(normalize(postDraft) || attachments.length);
  const hasFailures = attachments.some(item => item.error);
  const memberColorByPersonId = useMemo(() => {
    const map = new Map<string, MemberColor>();
    threadMembers.forEach((member, index) => map.set(member.personId, MEMBER_COLORS[index % MEMBER_COLORS.length]));
    return map;
  }, [threadMembers]);

  function getMemberColor(personId: string) {
    return memberColorByPersonId.get(normalize(personId)) ?? MEMBER_COLORS[MEMBER_COLORS.length - 1];
  }

  function beginAction(message: string) {
    if (actionLock.current) return false;
    liveGeneration.current++;
    actionLock.current = true;
    setBusy(true);
    setPendingAction(message);
    setStatus(null);
    return true;
  }

  function finishAction() {
    actionLock.current = false;
    setBusy(false);
    setPendingAction("");
  }

  async function loadCircles() {
    const body = await fetchJson<{ circles?: ConversationCircle[] }>("/api/conversations/circles");
    return Array.isArray(body.circles) ? body.circles : [];
  }

  async function loadCircleConversations(circleId: string) {
    const body = await fetchJson<{ conversations?: CircleConversation[] }>(`/api/conversations/circles/${encodeURIComponent(circleId)}/conversations`);
    return Array.isArray(body.conversations) ? body.conversations : [];
  }

  function applySelection(circleId: string, conversationId: string, options?: { preserveConversations?: boolean }) {
    const nextCircleId = normalize(circleId);
    setStatus(null);
    const nextConversationId = nextCircleId ? normalize(conversationId) : "";
    setFocus(undefined);
    if (nextCircleId !== selectedCircleId) setLoadingConversations(Boolean(nextCircleId));
    if (nextConversationId !== selectedConversationId) {
      setLoadingPosts(Boolean(nextConversationId));
      setPosts([]);
    }
    setSelectedCircleId(nextCircleId);
    setSelectedConversationId(nextConversationId);
    if (!nextCircleId) {
      setConversations([]);
      setPosts([]);
    } else {
      if (!options?.preserveConversations && nextCircleId !== selectedCircleId) {
        setConversations([]);
      }
      if (!nextConversationId) {
        setPosts([]);
      }
    }
    if (nextCircleId && nextConversationId && nextCircleId !== selectedCircleId) {
      setPosts([]);
    }
  }

  function writeShareUrl(circleId: string, conversationId: string, mode: "push" | "replace") {
    if (typeof window === "undefined") return;
    const nextUrl = buildShareUrl(circleId, conversationId);
    if (mode === "replace") {
      window.history.replaceState(null, "", nextUrl);
      return;
    }
    window.history.pushState(null, "", nextUrl);
  }

  function openGroups(mode: "push" | "replace" = "push") {
    if (actionLock.current) return;
    applySelection("", "");
    writeShareUrl("", "", mode);
  }

  function openCircle(circleId: string, mode: "push" | "replace" = "push") {
    if (actionLock.current) return;
    applySelection(circleId, "");
    writeShareUrl(circleId, "", mode);
  }

  function openConversation(circleId: string, conversationId: string, mode: "push" | "replace" = "push") {
    if (actionLock.current) return;
    applySelection(circleId, conversationId);
    writeShareUrl(circleId, conversationId, mode);
  }

  async function syncCircleSelection(circleId: string, preferredConversationId?: string, mode: "push" | "replace" | "none" = "none") {
    const [nextCircles, nextConversations] = await Promise.all([loadCircles(), loadCircleConversations(circleId)]);
    setCircles(nextCircles);
    const nextCircleId = nextCircles.some((circle) => circle.circleId === circleId) ? circleId : "";
    const nextConversationId =
      nextCircleId && preferredConversationId && nextConversations.some((conversation) => conversation.conversationId === preferredConversationId)
        ? normalize(preferredConversationId)
        : "";
    setConversations(nextCircleId ? nextConversations : []);
    if (nextConversationId && nextCircleId === selectedCircleId && nextConversationId === selectedConversationId) {
      setThreadRefresh((version) => version + 1);
    }
    applySelection(nextCircleId, nextConversationId, { preserveConversations: true });
    if (mode !== "none") {
      writeShareUrl(nextCircleId, nextConversationId, mode);
    }
  }

  async function refreshAfterSaved(circleId: string, conversationId: string, message: string) {
    setPendingAction("Saved. Updating the conversation…");
    try {
      await syncCircleSelection(circleId, conversationId);
      setStatus({ tone: "info", message });
    } catch {
      setStatus({ tone: "info", message: `${message} The latest list could not be loaded. Use Refresh to try again.` });
    }
  }

  useEffect(() => {
    writeShareUrl(startCircleId, startConversationId, "replace");
  }, [startCircleId, startConversationId]);

  useEffect(() => {
    function handlePopState() {
      if (actionLock.current) {
        writeShareUrl(selectedCircleId, selectedConversationId, "replace");
        return;
      }
      setStatus(null);
      const params = new URLSearchParams(window.location.search);
      const nextCircleId = normalize(params.get("circleId") ?? "");
      const nextConversationId = nextCircleId ? normalize(params.get("conversationId") ?? "") : "";
      const validCircleId = circles.some((circle) => circle.circleId === nextCircleId) ? nextCircleId : "";
      if (nextConversationId !== selectedConversationId) {
        setPosts([]);
        setLoadingPosts(Boolean(nextConversationId));
      }
      setSelectedCircleId(validCircleId);
      setSelectedConversationId(validCircleId ? nextConversationId : "");
      if (!validCircleId) {
        setConversations([]);
        setPosts([]);
        return;
      }
      if (validCircleId !== selectedCircleId) {
        setConversations([]);
        setPosts([]);
        return;
      }
      if (!nextConversationId) {
        setPosts([]);
      }
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [circles, selectedCircleId, selectedConversationId]);

  useEffect(() => {
    let cancelled = false;
    if (!selectedCircleId) {
      setLoadingConversations(false);
      setConversations([]);
      setSelectedConversationId("");
      setPosts([]);
      return;
    }
    setLoadingConversations(true);
    void (async () => {
      try {
        const nextConversations = await loadCircleConversations(selectedCircleId);
        if (cancelled) return;
        setConversations(nextConversations);
        setLoadedCircleId(selectedCircleId);
        setSelectedConversationId((current) => {
          return current && nextConversations.some((conversation) => conversation.conversationId === current) ? current : "";
        });
      } catch (error) {
        if (!cancelled) setStatus({ tone: "error", message: error instanceof Error ? error.message : "Failed to load conversations." });
      } finally {
        if (!cancelled) setLoadingConversations(false);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedCircleId, listRefresh]);

  useEffect(() => {
    let cancelled = false;
    historyGeneration.current++;
    setOlder("");
    setPaging(false);
    if (!activeThreadId) {
      setPosts([]);
      setLoadingPosts(false);
      return;
    }
    setLoadingPosts(true);
    void (async () => {
      try {
        const threadUrl = `/api/conversations/circles/${encodeURIComponent(selectedCircleId)}/conversations/${encodeURIComponent(activeThreadId)}`;
        const body = await fetchJson<{ posts?: ConversationPost[]; older?:string }>(`${threadUrl}/posts`);
        if (cancelled) return;
        setOlder(body.older || "");
        setPosts(Array.isArray(body.posts) ? body.posts : []);
        setLoadedThreadId(activeThreadId);
        setLoadingPosts(false);
      } catch (error) {
        if (!cancelled) setStatus({ tone: "error", message: error instanceof Error ? error.message : "Failed to load messages." });
      } finally {
        if (!cancelled) setLoadingPosts(false);
      }
    })();
    return () => { cancelled = true; };
  }, [activeThreadId, selectedCircleId, threadRefresh]);

  async function earlierMessages() {
    if (!older || paging) return;
    const generation = historyGeneration.current;
    setPaging(true);
    try {
      const url = `/api/conversations/circles/${encodeURIComponent(selectedCircleId)}/conversations/${encodeURIComponent(activeThreadId)}/posts`;
      const data = await fetchJson<{posts:ConversationPost[];older?:string}>(url + "?beforeImport=" + encodeURIComponent(older));
      if (generation !== historyGeneration.current) return;
      setOlder(data.older || "");
      setPosts(current => [...data.posts,...current]);
    } catch {
      if (generation === historyGeneration.current) setStatus({tone:"error",message:"Couldn’t load earlier messages. Try again."});
    } finally {
      if (generation === historyGeneration.current) setPaging(false);
    }
  }

  useEffect(() => {
    if (activeGroupUnread === null) return;
    setCircles((current) => current.some((circle) => circle.circleId === selectedCircleId && circle.unreadCount !== activeGroupUnread)
      ? current.map((circle) => circle.circleId === selectedCircleId ? { ...circle, unreadCount: activeGroupUnread } : circle)
      : current);
  }, [activeGroupUnread, selectedCircleId]);

  useEffect(() => {
    const generation = uploadGeneration.current;
    setMediaSourceMenuOpen(false);
    return () => { uploadGeneration.current = generation + 1; };
  }, [selectedCircleId, selectedConversationId]);
  useEffect(() => { setNewTopicOpen(false); setNewConversationTitle(""); setInitialMessage(""); }, [selectedCircleId]);
  useEffect(() => {
    // The server and the phone can be on different calendar days at first render.
    setLocalTimeReady(true);
    const update = () => setIsMobileDevice(detectMobileDevice());
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);
  const input = useRef<HTMLTextAreaElement>(null);
  const pendingRead = useRef("");
  const latestRead = useRef("");
  const liveGeneration = useRef(0);
  const replyPost = posts.find(post=>post.postId===replyId);
  const styleFor = (id:string) => memberChipStyle(getMemberColor(id));
  useLayoutEffect(() => {
    if (!input.current) return;
    input.current.style.height = "auto";
    input.current.style.height = input.current.scrollHeight + 2 + "px";
  }, [postDraft, selectedConversationId]);
  useEffect(() => {
    liveGeneration.current++;
    latestRead.current = "";
    pendingRead.current = "";
    setMenu(null);
    setMemberGroup("");
    setTagDialog(null);
    setManagementDialog(null);
  }, [selectedCircleId, selectedConversationId, threadRefresh]);
  async function acknowledge(through:string) {
    if (!activeThreadId || !selectedConversation || loadingPosts || document.hidden) return;
    const key = activeThreadId + ":" + through;
    if (latestRead.current===key || pendingRead.current===key) return;
    pendingRead.current = key;
    const generation = historyGeneration.current;
    try {
      const receipt = await fetchJson<{ok?:boolean}>(`/api/conversations/circles/${encodeURIComponent(selectedCircleId)}/conversations/${encodeURIComponent(activeThreadId)}/read`,
        {method:"POST", body:JSON.stringify({through})});
      if (!receipt.ok || generation!==historyGeneration.current || pendingRead.current!==key) return;
      latestRead.current = key;
      if(through&&selectedConversation.unreadCount)master(session.personId,"Read a message");
      setConversations(current=>current.map(t=>t.conversationId===activeThreadId && (!through || !t.lastActivityAt || t.lastActivityAt<=through)
        ? {...t, unreadCount:0, memberLastReadAt:through || t.memberLastReadAt} : t));
    } catch {
      if (generation===historyGeneration.current) setStatus({tone:"error",message:"Couldn’t update your read position. Use Refresh to retry."});
    } finally {
      if (pendingRead.current===key) pendingRead.current="";
    }
  }

  // Only refresh the visible level. Do not run the navigation/loading flow on an incoming event.
  useShareUpdates(session.personId, async (force) => {
    if (actionLock.current || loadingPosts || loadingConversations || paging) return false;
    const generation = liveGeneration.current;
    const stale = () => actionLock.current || generation!==liveGeneration.current;
    const [groups,topics] = await Promise.all([
      loadCircles(), selectedCircleId ? loadCircleConversations(selectedCircleId) : Promise.resolve([]),
    ]);
    if (stale()) return false;
    setCircles(groups);
    if (!selectedCircleId) return true;
    if (!groups.some(g=>g.circleId===selectedCircleId)) {
      openGroups("replace");
      setStatus({tone:"info",message:"Your group access has changed."});
      return true;
    }
    const active = topics.find(t=>t.conversationId===selectedConversationId);
    if (selectedConversationId && !active) {
      openCircle(selectedCircleId,"replace");
      setConversations(topics);
      return true;
    }
    if (active && selectedConversation && (force || active.lastActivityAt!==selectedConversation.lastActivityAt ||
      active.updatedAt!==selectedConversation.updatedAt || active.unreadCount>selectedConversation.unreadCount)) {
      const url=`/api/conversations/circles/${encodeURIComponent(selectedCircleId)}/conversations/${encodeURIComponent(activeThreadId)}/posts`;
      const since = !force && !active.origin && !topics.some(t=>t.origin?.parent===activeThreadId) && active.lastActivityAt!==selectedConversation.lastActivityAt && selectedConversation.lastActivityAt;
      const data = await fetchJson<{posts:ConversationPost[]}>(since ? url+"?since="+encodeURIComponent(since) : url);
      if (stale()) return false;
      const changed = new Map(data.posts.map(post=>[post.postId,post]));
      setPosts(current=>[
        ...current.filter(post=>!changed.has(post.postId) && (since || post.postId.startsWith("wa-"))),
        ...data.posts,
      ].sort((a,b)=>a.createdAt.localeCompare(b.createdAt) || a.postId.localeCompare(b.postId)));
    }
    setConversations(topics);
    return true;
  },true);

  function onFilePickerChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    setMediaSourceMenuOpen(false);
    if (actionLock.current || hasFailures || !files.length) return;
    const accepted: Attachment[] = [];
    const skipped: string[] = [];
    for (const file of files) {
      const label=file.type.startsWith("image/")?"Photo "+(files.indexOf(file)+1):file.name;
      const error = attachmentError(file);
      if (error) skipped.push(`${label}: ${error}`);
      else if (attachments.length + accepted.length >= MAX_ATTACHMENTS) skipped.push(`${label}: maximum ${MAX_ATTACHMENTS} per send`);
      else accepted.push({ file, id: crypto.randomUUID() });
    }
    setAttachments(current => [...current, ...accepted]);
    setStatus(skipped.length ? { tone: "error", message: `Skipped ${skipped.length}. ${skipped.slice(0, 2).join(" · ")}` } : null);
  }

  function openMediaPicker(source: MediaSource) {
    setMediaSourceMenuOpen(false);
    const pickers = { camera: cameraPickerRef, record: recorderRef, library: libraryPickerRef, files: filePickerRef };
    pickers[source].current?.click();
  }

  function handleAddMediaClick() {
    if (isMobileDevice) {
      setMediaSourceMenuOpen((current) => !current);
      return;
    }
    openMediaPicker("files");
  }

  function removeAttachment(id: string) {
    if (actionLock.current) return;
    setAttachments(current => current.filter(item => item.id !== id));
    setStatus(null);
  }

  function clearComposer() {
    setComposerRecipientIds([]);
    setExpanding([]);
    setComposerSearch("");
    setComposerGroupTitle("");
    setComposerDescription("");
    setComposerAdvancedOpen(false);
    setComposerSideFilter("both");
  }

  function toggleRecipient(personId: string) {
    setComposerRecipientIds((current) => current.includes(personId) ? current.filter((entry) => entry !== personId) : uniqueIds([...current, personId]));
  }

  function removeRecipient(personId: string) {
    setComposerRecipientIds((current) => current.filter((entry) => entry !== personId));
  }

  function applyRelationship(personIds: string[], label: string) {
    if (!personIds.length) return;
    setComposerRecipientIds((current) => uniqueIds([...current, ...personIds]));
    setStatus({ tone: "info", message: `${label} added.` });
  }

  async function closeComposer() {
    setComposerOpen(false);
    clearComposer();
  }

  function closePrivate(){
    setDirectOpen(false);setPrivateText("");clearComposer();
    directRetry.current={key:"",id:""};
  }
  async function sendPrivate(){
    const person=composerRecipients[0],message=privateText.trim();
    if(!person||!message||!beginAction("Sending message…"))return;
    const key=JSON.stringify([person.personId,message]);
    if(directRetry.current.key!==key)directRetry.current={key,id:crypto.randomUUID()};
    try{
      const {groupId,topic}=await sendCalendarMessage({kind:"private",id:person.personId,name:person.displayName},
        session.personId,session.username,"Private messages",message,directRetry.current.id,[session.personId,person.personId]);
      closePrivate();
      master(session.personId,"Send a message");
      try{await syncCircleSelection(groupId,topic,"push");}
      catch{setStatus({tone:"info",message:"Sent. Refresh Share to open the conversation."});}
    }catch(error){
      setStatus({tone:"error",message:error instanceof TypeError?"Send couldn’t be confirmed. Check Share before retrying.":"Check your access to this person and try again."});
    }finally{finishAction();}
  }

  async function createGroupFromComposer() {
    if (!canCreateGroup) return;
    if (!beginAction("Creating group…")) return;
    try {
      const title = normalize(composerGroupTitle) || composerAutoGroupTitle || "Family Group";
      const circleBody = await fetchJson<{ circle?: ConversationCircle; duplicate?: boolean }>("/api/conversations/circles", {
        method: "POST",
        body: JSON.stringify({
          title,
          description: normalize(composerDescription),
          memberPersonIds: composerRecipientIds,
        }),
      });
      const circle = circleBody.circle;
      if (!circle) throw new Error("No group returned.");

      setCircles((current) => [...current.filter((item) => item.circleId !== circle.circleId), circle]);
      applySelection(circle.circleId, "");
      writeShareUrl(circle.circleId, "", "push");
      await closeComposer();
      setStatus({
        tone: "info",
        message: circleBody.duplicate ? `Existing group "${circle.title}" was opened.` : `Group "${circle.title}" created.`,
      });
    } catch (error) {
      setStatus({ tone: "error", message: error instanceof Error ? error.message : "Failed to create group." });
    } finally {
      finishAction();
    }
  }

  async function createConversation() {
    if (!selectedCircle) return;
    const title = normalize(newConversationTitle);
    if (!title) return;
    if (!beginAction("Creating topic…")) return;
    try {
      const body = await fetchJson<{ conversation?: CircleConversation }>(`/api/conversations/circles/${encodeURIComponent(selectedCircle.circleId)}/conversations`, {
        method: "POST",
        body: JSON.stringify({
          title,
          initialMessage: normalize(initialMessage),
        }),
      });
      if (body.conversation) {
        const created = body.conversation;
        setConversations((current) => [...current.filter((item) => item.conversationId !== created.conversationId), created]);
        applySelection(selectedCircle.circleId, created.conversationId, { preserveConversations: true });
        writeShareUrl(selectedCircle.circleId, created.conversationId, "push");
      }
      life.suggest(initialMessage,"Conversation");
      setNewTopicOpen(false);
      setNewConversationTitle("");
      setInitialMessage("");
      setStatus({ tone: "info", message: "Topic created." });
    } catch (error) {
      setStatus({ tone: "error", message: error instanceof Error ? error.message : "Failed to create topic." });
    } finally {
      finishAction();
    }
  }

  function showSavedPost(saved: ConversationPost) {
    setPosts(current => current.some(item => item.postId === saved.postId) ? current : [...current, saved]);
    updateActivity(saved.createdAt, saved.caption, saved.media);
  }

  async function createPost(retryId?: string) {
    if (!selectedCircle || !selectedConversation) return;
    const caption = normalize(postDraft);
    if (!caption && !attachments.length) return;
    if (attachments.length && caption.length > 4000) {
      setStatus({ tone: "error", message: "Shorten the attachment caption to 4,000 characters or fewer." });
      return;
    }
    const url = `/api/conversations/circles/${encodeURIComponent(selectedCircle.circleId)}/conversations/${encodeURIComponent(selectedConversation.conversationId)}/posts`;
    if (!beginAction(attachments.length ? "Preparing attachments…" : "Sending message…")) return;
    const generation = uploadGeneration.current;
    try {
      if (!attachments.length) {
        const result = await fetchJson<{ post?: ConversationPost }>(url, {
          method: "POST", body: JSON.stringify({ caption,...sendFields(caption) }),
        });
        sendKeys.current.delete(selectedConversationId);
        if(memberList.length>=3)life.suggest(caption,"Conversation");
        master(session.personId,"Send a message");
        setPostDraft("");
        if (result.post) showSavedPost(result.post);
        setStatus({ tone: "info", message: result.post ? "Message sent." : "Message sent. Refresh the conversation to see it." });
        return;
      }
      const albumId = attachments.length > 1 && !hasFailures ? crypto.randomUUID() : null;
      const queue = attachments.map((item, index) => ({
        ...item, album: albumId ? { id: albumId, index } : item.album,
      }));
      const targets = queue.filter(item => !retryId || item.id === retryId);
      const sent = new Set<string>();
      let warnings = 0;
      setAttachments(queue.map(item => targets.includes(item) ? { ...item, error: "", progress: "Waiting" } : item));
      for (const [index, item] of targets.entries()) {
        if (generation !== uploadGeneration.current) return;
        const update = (patch: Partial<Attachment>) => {
          if (generation !== uploadGeneration.current) return;
          setAttachments(current => current.map(entry => entry.id === item.id ? { ...entry, ...patch } : entry));
        };
        try {
          const result = await sendDirectUpload<{ post?: ConversationPost; warning?: string }>({
            file: item.file, caption, album: item.album, job: item.job ?? null, replyToPostId:replyPost?.postId,
            viewer:session.personId,recipients:memberList.map(m=>m.personId),
            url: url + "/upload/direct",
            onPrepared: job => update({ job }),
            onProgress: progress => {
              if (generation !== uploadGeneration.current) return;
              setPendingAction(targets.length === 1 ? progress : `${index + 1} of ${targets.length} · ${progress}`);
              update({ progress });
            },
          });
          if (generation !== uploadGeneration.current) return;
          if (!result?.post?.postId) throw new Error("Send not confirmed. Retry to check this file.");
          showSavedPost(result.post);
          if (result.warning === "thumbnail_unavailable") warnings++;
          sent.add(item.id);
          update({ progress: "Sent" });
        } catch (error) {
          update({ progress: "", error: error instanceof Error ? error.message : "Upload failed. Retry this file." });
        }
      }
      if (generation !== uploadGeneration.current) return;
      setAttachments(current => current.filter(item => !sent.has(item.id)));
      const remaining = queue.length - sent.size;
      if (!remaining) {
        if(memberList.length>=3)life.suggest(caption,"Photo caption");
        setReplyId("");
        master(session.personId,"Send a message");
        setPostDraft("");
      }
      const outcome = remaining ? `${sent.size} sent · ${remaining} unsent. Retry or remove the remaining files.`
        : sent.size === 1 ? "Attachment sent." : `${sent.size} attachments sent.`;
      setStatus({ tone: remaining ? "error" : "info", message: outcome + (warnings ? ` ${warnings} saved without a thumbnail.` : "") });
    } catch (error) {
      setStatus({ tone: "error", message: error instanceof Error ? error.message : "Failed to send message." });
    } finally {
      finishAction();
    }
  }

  async function createComment(postId: string) {
    if (!selectedCircle || !selectedConversation) return;
    const commentText = normalize(postDraft);
    if (!commentText) return;
    if (!beginAction("Sending reply…")) return;
    try {
      const result = await fetchJson<{ comment?: ConversationComment }>(`/api/conversations/circles/${encodeURIComponent(selectedCircle.circleId)}/conversations/${encodeURIComponent(selectedConversation.conversationId)}/posts/${encodeURIComponent(postId)}/comments`, {
        method: "POST",
        body: JSON.stringify({ commentText,...sendFields(commentText,postId) }),
      });
      sendKeys.current.delete(selectedConversationId);
      if(memberList.length>=3)life.suggest(commentText,"Reply");
      master(session.personId,"Send a message");
      setPostDraft("");
      setReplyId("");
      if (result.comment) {
        const saved = result.comment;
        setPosts((current) => current.map((post) => post.postId === postId
          ? { ...post, comments: [...post.comments.filter((item) => item.commentId !== saved.commentId), saved] } : post));
        updateActivity(saved.createdAt, saved.commentText, null);
      }
      setStatus({ tone: "info", message: result.comment ? "Reply sent." : "Reply sent. Refresh the conversation to see it." });
    } catch (error) {
      setStatus({ tone: "error", message: error instanceof Error ? error.message : "Failed to add comment." });
    } finally {
      finishAction();
    }
  }

  function updateActivity(createdAt: string, text: string, media: ConversationPostMedia | null) {
    setCircles((current) => current.map((circle) => circle.circleId === selectedCircleId ? { ...circle, lastActivityAt: createdAt } : circle));
    setConversations((current) => current.map((conversation) => conversation.conversationId === selectedConversationId
      ? { ...conversation, lastActivityAt: createdAt, updatedAt:createdAt, previewCreatedAt: createdAt, previewText: text, previewAuthorId:session.personId,previewAuthorName:"You",
        previewMediaKind: media?.mediaKind ?? "", previewImageUrl: media?.mediaKind === "image" ? media.previewUrl || media.originalUrl : "",
        previewOriginalUrl: media?.originalUrl ?? "" } : conversation));
  }

  async function deletePost(postId: string) {
    if (!selectedCircle || !selectedConversation) return;
    if (!beginAction("Deleting post…")) return;
    try {
      await fetchJson<{ ok?: boolean }>(
        `/api/conversations/circles/${encodeURIComponent(selectedCircle.circleId)}/conversations/${encodeURIComponent(selectedConversation.conversationId)}/posts/${encodeURIComponent(postId)}`,
        { method: "DELETE" },
      );
      setPosts((current) => current.filter((post) => post.postId !== postId));
      await refreshAfterSaved(selectedCircle.circleId, selectedConversation.conversationId, "Post deleted.");
    } catch (error) {
      setStatus({ tone: "error", message: error instanceof Error ? error.message : "Failed to delete post." });
    } finally {
      finishAction();
    }
  }

  async function deleteComment(postId: string, commentId: string) {
    if (!selectedCircle || !selectedConversation) return;
    if (!beginAction("Deleting reply…")) return;
    try {
      await fetchJson<{ ok?: boolean }>(
        `/api/conversations/circles/${encodeURIComponent(selectedCircle.circleId)}/conversations/${encodeURIComponent(selectedConversation.conversationId)}/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
        { method: "DELETE" },
      );
      setPosts((current) => current.map((post) => post.postId === postId ? { ...post, comments: post.comments.filter((comment) => comment.commentId !== commentId) } : post));
      await refreshAfterSaved(selectedCircle.circleId, selectedConversation.conversationId, "Comment deleted.");
    } catch (error) {
      setStatus({ tone: "error", message: error instanceof Error ? error.message : "Failed to delete comment." });
    } finally {
      finishAction();
    }
  }

  function openTagDialog(post:ConversationPost) {
    if(post.media?.mediaKind==="image")setTagDialog({postId:post.postId,fileId:post.media.fileId});
  }

  async function saveGroupName() {
    if (!managementDialog || managementDialog.kind !== "group-name") return;
    const title = normalize(managementDialog.value);
    if (!title) return;
    if (!beginAction("Saving group name…")) return;
    try {
      const body = await fetchJson<{ circle?: ConversationCircle }>(`/api/conversations/circles/${encodeURIComponent(managementDialog.circle.circleId)}`, {
        method: "PATCH",
        body: JSON.stringify({ title }),
      });
      if (body.circle) {
        setCircles((current) => current.map((circle) => circle.circleId === body.circle?.circleId ? body.circle : circle));
      } else {
        setCircles(await loadCircles());
      }
      setManagementDialog(null);
      setStatus({ tone: "info", message: "Group name updated." });
    } catch (error) {
      setStatus({ tone: "error", message: error instanceof Error ? error.message : "Failed to update group name." });
    } finally {
      finishAction();
    }
  }

  async function saveConversationName() {
    if (!managementDialog || managementDialog.kind !== "conversation-name") return;
    const title = normalize(managementDialog.value);
    if (!title) return;
    if (!beginAction("Saving thread name…")) return;
    try {
      const body = await fetchJson<{ conversation?: CircleConversation }>(
        `/api/conversations/circles/${encodeURIComponent(managementDialog.conversation.circleId)}/conversations/${encodeURIComponent(managementDialog.conversation.conversationId)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ title }),
        },
      );
      if (body.conversation) {
        setConversations((current) => current.map((conversation) => conversation.conversationId === body.conversation?.conversationId ? body.conversation : conversation));
      } else if (selectedCircleId) {
        setConversations(await loadCircleConversations(selectedCircleId));
      }
      setManagementDialog(null);
      setStatus({ tone: "info", message: "Thread name updated." });
    } catch (error) {
      setStatus({ tone: "error", message: error instanceof Error ? error.message : "Failed to update thread name." });
    } finally {
      finishAction();
    }
  }

  async function deleteConversation() {
    if (!managementDialog || managementDialog.kind !== "delete-conversation") return;
    const { conversation } = managementDialog;
    if (!beginAction("Deleting thread…")) return;
    try {
      await fetchJson<{ ok?: boolean }>(
        `/api/conversations/circles/${encodeURIComponent(conversation.circleId)}/conversations/${encodeURIComponent(conversation.conversationId)}`,
        { method: "DELETE", body: "{}" },
      );
      setConversations((current) => current.filter((item) => item.conversationId !== conversation.conversationId));
      if (selectedConversationId === conversation.conversationId) {
        applySelection(conversation.circleId, "", { preserveConversations: true });
        writeShareUrl(conversation.circleId, "", "replace");
      }
      setManagementDialog(null);
      await refreshAfterSaved(conversation.circleId, "", "Thread deleted.");
    } catch (error) {
      setStatus({ tone: "error", message: error instanceof Error ? error.message : "Failed to delete thread." });
    } finally {
      finishAction();
    }
  }

  async function refreshGroupAccess() {
    const next = await loadCircles();
    setCircles(next);
    if (!selectedCircleId) return;
    if (!next.some((circle) => circle.circleId === selectedCircleId)) {
      applySelection("", "");
      writeShareUrl("", "", "replace");
      setPosts([]);
    } else {
      setThreadRefresh((value) => value + 1);
    }
  }

  const actionFeedback = <ActionFeedback floating pending={pendingAction} message={status?.message} error={status?.tone === "error"} />;
  const modalCircle = circles.find(circle => circle.circleId===memberGroup);
  const hint = <p className="group-hint">Each topic has its own group chat.</p>;
  const sendLabel = busy ? "Working…" : hasFailures ? "Retry unsent" : attachments.length > 1 ? `Send ${attachments.length}` : "Send";
  function replyTo(post: ConversationPost,question?:string) {
    if (attachments.length) { setStatus({tone:"info",message:"Send or remove the attached files before replying."}); return; }
    if(question&&!postDraft.trim())setPostDraft(question);
    if(!post.referenceOnly)setReplyId(post.postId);
    requestAnimationFrame(() => input.current?.focus());
  }
  function switchTopic(topic: CircleConversation) {
    setMenu(null);
    if (topic.conversationId!==selectedConversationId) openConversation(topic.circleId,topic.conversationId);
  }
  const topics = selectedConversation ? [selectedConversation, ...sortedConversations.filter(t=>t!==selectedConversation).slice(0,2)] : [];
  const memberList = selectedCircle?.members ?? [];
  const audienceKey=JSON.stringify(memberList.map(m=>m.personId).sort());
  useEffect(()=>{
    if(activeThreadId&&memberList.length&&!postDraft&&!attachments.length&&!replyPost)
      audiences.current.set(activeThreadId,audienceKey);
  },[activeThreadId,memberList.length,postDraft,attachments.length,replyPost,audienceKey]);
  function sendOrReview(){
    if(replyId&&!replyPost){setStatus({tone:"error",message:"The original message is unavailable. Cancel the reply or load earlier messages."});return;}
    const original=audiences.current.get(activeThreadId);
    if(original&&original!==audienceKey){
      setConfirmReply({topic:activeThreadId,post:replyPost?.postId||"",message:postDraft,audience:audienceKey});
    }else void (replyPost&&!attachments.length?createComment(replyPost.postId):createPost());
  }
  const topicActions:TopicActions|undefined=selectedConversation?{
    topic:selectedConversation,topics:conversations,
    visit(id,source,carry){
      if(busy)return;
      if(carry&&postDraft){
        if(drafts[id]||attachments.length){
          setStatus({tone:"info",message:"A draft is already open. Finish it before moving this reply."});return;
        }
        setDrafts(current=>({...current,[id]:postDraft,[activeThreadId]:""}));
      }
      openConversation(selectedCircleId,id);
      setFocus(source);
      if(carry)requestAnimationFrame(()=>input.current?.focus());
    },
    async submit(body){
      if(!beginAction("Checking conversation…"))throw Error();
      try{
        const url=`/api/conversations/circles/${encodeURIComponent(selectedCircleId)}/conversations/${encodeURIComponent(activeThreadId)}/actions`;
        const result=await fetchJson<{topic:string;parent:string;total:number;title:string}>(url,{method:"POST",
          body:JSON.stringify({...body,viewer:session.personId,recipients:memberList.map(m=>m.personId)})});
        if(result.topic){
          if(body.action==="branch")master(session.personId,"Branch topic");
          await syncCircleSelection(selectedCircleId,result.topic,result.topic===activeThreadId?"none":"replace");
        }
        return result;
      }finally{finishAction();}
    }
  }:undefined;
  const homeLink=useRef<HTMLAnchorElement>(null);
  const heading = selectedCircle && <header>
    <div className="chat-head">
      <button className="chat-icon conversation-back-button" aria-label={selectedConversationId ? "Back to conversations" : "Back to groups"}
        disabled={busy} onClick={() => selectedConversationId ? openCircle(selectedCircle.circleId) : openGroups()}><Icon name="back" size={24} /></button>
      <h1 title={selectedCircle.title}>{selectedCircle.title}</h1>
      <button className="chat-members" aria-label={`View ${memberList.length} members`} aria-haspopup="dialog" onClick={()=>setMemberGroup(selectedCircle.circleId)}>
        {memberList.slice(0,5).map(member=><span className="chat-avatar" key={member.personId} style={styleFor(member.personId)}>{initials(member.displayName || member.personId).slice(0,1)}</span>)}
        {memberList.length>5 && "+"+(memberList.length-5)}
      </button>
      <button className="chat-icon" aria-haspopup="dialog" disabled={busy} aria-label={selectedConversationId?"Conversation options":"Group options"} onClick={()=>setMenu("options")}><Icon name="menu" /></button>
    </div>
    {selectedConversationId && <nav className="chat-topics" aria-label="Conversations">
      <Link ref={homeLink} href="/" className="chat-shortcut" prefetch={false} onNavigate={()=>{setNavigationDay();startNavigation("home");}}>Home</Link>
      <button className="chat-shortcut new-topic" disabled={busy} onClick={()=>setNewTopicOpen(true)}>+ New topic</button>
      {topics.map(t=><button className="chat-shortcut" key={t.conversationId} title={t.title}
        aria-current={t===selectedConversation?"page":undefined} disabled={busy} onClick={()=>switchTopic(t)}>
        <span>{t.title}</span>{unreadBadge(t.unreadCount)}</button>)}
      <button className="chat-icon" aria-label="All conversations" disabled={busy} onClick={()=>setMenu("topics")}><Icon name="list" /></button>
    </nav>}
    {topicActions&&<BranchHeader key={activeThreadId} actions={topicActions} busy={busy}/>}
  </header>;

  return (
    <main className={`shell share-shell${selectedCircle ? " reading-share" : ""}`}
      onTouchStart={e=>{const t=e.touches[0];swipe.current=t&&e.touches.length===1?{x:t.clientX,y:t.clientY}:null;}}
      onTouchEnd={e=>{
        const t=e.changedTouches[0],p=swipe.current;swipe.current=null;
        if(!busy&&p&&t&&t.clientX-p.x>Math.max(85,2*Math.abs(t.clientY-p.y))&&!document.querySelector("dialog[open]")&&!window.getSelection()?.toString())homeLink.current?.click();
      }}>
      {!selectedCircle && <FamailinkChrome active="conversations" username={session.username} personId={session.personId} unread={circles.reduce((sum,c)=>sum+c.unreadCount,0)} />}
      {!directOpen && !composerOpen && !managementDialog && !tagDialog && !newTopicOpen && actionFeedback}
      {directOpen&&<ShareDialog title="New message" busy={busy} close={closePrivate}>
        {actionFeedback}
        {composerRecipients[0]?<>
          <p>Private · <strong>{composerRecipients[0].displayName}</strong> <button className="secondary-button" disabled={busy} onClick={()=>setComposerRecipientIds([])}>Change</button></p>
          <textarea autoFocus className="input" placeholder="Write a message" aria-label="Private message" value={privateText} disabled={busy}
            onChange={e=>setPrivateText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void sendPrivate();}}}/>
          <button className="primary-button" disabled={busy||!privateText.trim()} onClick={()=>void sendPrivate()}>Send</button>
        </>:<>
          <input className="input" autoFocus type="search" aria-label="Find a relative" placeholder="Find a relative" value={composerSearch} onChange={e=>setComposerSearch(e.target.value)}/>
          {!directory?(directoryFailed?<button onClick={()=>setRetryDirectory(n=>n+1)}>Retry loading relatives</button>:<p role="status">Loading relatives…</p>):
            <div className="private-picker">{(hasComposerSearch?filteredPeople:people.filter(p=>p.personId!==session.personId).slice(0,8)).map(p=>
              <button key={p.personId} className="secondary-button" onClick={()=>setComposerRecipientIds([p.personId])}>{p.displayName}</button>)}
            {hasComposerSearch&&!filteredPeople.length&&<p>No matching relatives</p>}</div>}
          <button className="secondary-button" onClick={()=>{closePrivate();setComposerOpen(true);}}>Choose a group audience</button>
        </>}
      </ShareDialog>}

      {currentView === "groups" ? <section className="share-inbox" aria-label="Family groups">
        <div className="inbox-actions">
          <button className="primary-button" onClick={()=>setDirectOpen(true)}><Icon name="message" size={18}/>New message</button>
          <button className="inbox-options" onClick={()=>setComposerOpen(true)}>Add Group</button>
          <button className="inbox-options" aria-haspopup="dialog" onClick={()=>setMenu("settings")}><Icon name="menu" />Options</button>
        </div>
        {life.panel}
        <h2>Private messages</h2>
        {!sortedCircles.some(c=>c.directTopic)&&<p className="inbox-empty">Start a private conversation with New message.</p>}
        {sortedCircles.filter(c=>c.directTopic).map(c=><div key={c.circleId} className="inbox-group">
          <button className="inbox-open" onClick={()=>openConversation(c.circleId,c.directTopic!)}>
            <strong>{c.members.find(m=>m.personId!==session.personId)?.displayName||"Private conversation"}</strong>
            <span>Private</span><Icon name="next" size={18}/>
          </button>
          <div className="inbox-meta">
            <button className="inbox-members" onClick={()=>openCircle(c.circleId)}>All topics &amp; earlier chats</button>
            {c.unreadCount>0&&<span className="inbox-unread">{c.unreadCount} unread in all topics</span>}
          </div>
        </div>)}
        <h2>Groups &amp; topics</h2>
        {!sortedCircles.length && <p className="inbox-empty">No groups yet. Add a group to start sharing.</p>}
        {sortedCircles.filter(circle=>!circle.directTopic).map(circle => <div key={circle.circleId} className="inbox-group">
          <button className="inbox-open" onClick={()=>openCircle(circle.circleId)}>
            <strong>{circle.title}</strong><span className={`inbox-unread${circle.unreadCount?"":" is-read"}`}>
              <span className={circle.unreadCount?"conversation-unread":undefined}>{circle.unreadCount}</span> unread</span><Icon name="next" size={18} />
          </button>
          <div className="inbox-meta">
            <button className="inbox-members" aria-haspopup="dialog" aria-label={`${circle.members.length} members in ${circle.title}`}
              onClick={()=>setMemberGroup(circle.circleId)}><Icon name="members" size={17} />{circle.members.length} {circle.members.length===1?"member":"members"}</button>
            <time dateTime={circle.lastActivityAt}>{localTimeReady ? formatDate(circle.lastActivityAt) : null}</time>
          </div>
        </div>)}
        <a href="/family?tab=life" className="life-link">My life event suggestions</a>
      </section> : <section className={`fl-chat${selectedConversationId ? "" : " group-view"}`} aria-label={selectedCircle?.title}>
        {heading}
        {!selectedConversationId ? <>
          <div><div className="group-tools"><h2>Conversations</h2>
            <button disabled={busy||!selectedCircle} onClick={()=>{
              const original=memberList.map(m=>m.personId).filter(id=>id!==session.personId);
              setExpanding(original);setComposerRecipientIds(original);setComposerOpen(true);
            }}>Add members</button>
            <button disabled={busy || !selectedCircle} onClick={()=>setNewTopicOpen(true)}><Icon name="plus" size={18} />New topic</button>
          </div>{hint}</div>
          <nav className="group-list" aria-label="Conversations">
            {loadingConversations ? <ActionFeedback pending="Loading conversations…" /> :
              loadedCircleId===selectedCircleId && !conversations.length && <p className="group-empty">No conversations yet. Start a new topic to send the first message.</p>}
            {sortedConversations.map(t => {
              const author = t.previewAuthorId===session.personId ? "You" : memberList.find(m=>m.personId===t.previewAuthorId)?.displayName || t.previewAuthorName;
              return <button className={"group-topic"+(t.unreadCount?" unread":"")} key={t.conversationId} onClick={()=>switchTopic(t)}>
                {t.previewImageUrl ? <img alt="" className="fl-share-thumb" src={t.previewImageUrl} /> :
                  author ? <span aria-hidden="true" className="chat-avatar" style={styleFor(t.previewAuthorId)}>{initials(author)}</span> :
                  <span className="chat-avatar empty-avatar"><Icon name="message" /></span>}
                <strong>{t.kind==="direct"?"Private · ":""}{t.title}</strong><time>{shortTime(t.previewCreatedAt || t.lastActivityAt)}</time>
                <span className="group-preview">{author && <><b>{author}</b> · </>}{t.previewText || (t.previewMediaKind==="image"?"Photo":t.previewMediaKind || "No messages yet")}</span>
                {unreadBadge(t.unreadCount)}
              </button>;
            })}
          </nav>
        </> : <>
          {loadingConversations || loadingPosts || loadedThreadId !== activeThreadId || !selectedConversation ?
            <div>{(loadingConversations || loadingPosts) && <ActionFeedback pending={loadingConversations?"Loading conversations…":"Loading messages…"} />}</div> :
            <ShareThread key={activeThreadId} viewer={session.personId} members={memberList} posts={posts} memberStyle={styleFor}
              topicActions={topicActions} focus={focus}
              source={activeThreadId===startConversationId&&sourcePost&&sourceReply?{post:sourcePost,reply:sourceReply}:undefined}
              unread={selectedConversation.unreadCount} lastRead={selectedConversation.memberLastReadAt}
              busy={busy} loading={loadingPosts} paging={paging} older={older} earlier={earlierMessages} onRead={acknowledge}
              reply={replyTo} tag={openTagDialog} editing={Boolean(tagDialog || menu || memberGroup || managementDialog || confirmReply)}
              remove={deletePost} removeComment={deleteComment} />}
          <footer>
          {life.panel}
          <input
            ref={filePickerRef}
            type="file"
            className="conversation-hidden-input"
            accept={SUPPORTED_MEDIA_ACCEPT}
            multiple
            onChange={onFilePickerChange}
          />
          <input
            ref={libraryPickerRef}
            type="file"
            className="conversation-hidden-input"
            accept="image/*,video/*"
            multiple
            onChange={onFilePickerChange}
          />
          <input
            ref={cameraPickerRef}
            type="file"
            className="conversation-hidden-input"
            accept="image/*"
            capture="environment"
            onChange={onFilePickerChange}
          />
          <input ref={recorderRef} type="file" className="conversation-hidden-input"
            accept="video/*" capture="environment" onChange={onFilePickerChange} />
            {replyPost && <div className="chat-context">
              {replyPost.media?.mediaKind==="image" && <img alt="" src={replyPost.media.previewUrl || replyPost.media.originalUrl} />}
              <div><b>Replying to {replyPost.authorPersonId===session.personId?"yourself":replyPost.authorDisplayName}</b>
                <p>{quoteText(replyPost)}</p></div>
              <button disabled={busy||hasFailures} aria-label="Cancel reply" className="chat-icon" onClick={()=>setReplyId("")}><Icon name="close" size={17} /></button>
            </div>}
            {!!attachments.length && <AttachmentTray items={attachments} busy={busy} onRemove={removeAttachment} onRetry={id => void createPost(id)} />}
            <div className="chat-compose">
            <div className="conversation-media-picker">
              <button
                className="chat-icon conversation-add-media-button"
                type="button"
                aria-label={isMobileDevice ? "Choose media source" : "Add media"}
                aria-expanded={isMobileDevice ? mediaSourceMenuOpen : undefined}
                disabled={busy || hasFailures || attachments.length >= MAX_ATTACHMENTS}
                onClick={handleAddMediaClick}
              >
                <Icon name="attach" /><span className="compose-label">Media</span>
              </button>
              {mediaSourceMenuOpen && isMobileDevice ? (
                <div className="conversation-media-source-menu" role="menu" aria-label="Media source">
                  <button type="button" role="menuitem" onClick={() => openMediaPicker("camera")}>
                    Camera
                  </button>
                  <button type="button" role="menuitem" onClick={() => openMediaPicker("record")}>
                    Record video
                  </button>
                  <button type="button" role="menuitem" onClick={() => openMediaPicker("library")}>
                    Photo Library
                  </button>
                  <button type="button" role="menuitem" onClick={() => openMediaPicker("files")}>
                    Files
                  </button>
                </div>
              ) : null}
            </div>
              <Expressions key={activeThreadId} disabled={busy||hasFailures} media={attachments.length<MAX_ATTACHMENTS}
                attach={file=>{const error=attachmentError(file);if(error)setStatus({tone:"error",message:error});
                  else setAttachments(items=>[...items,{file,id:crypto.randomUUID()}]);}}
                insert={emoji=>{
                  const start=input.current?.selectionStart??postDraft.length,end=input.current?.selectionEnd??start;
                  setPostDraft(postDraft.slice(0,start)+emoji+postDraft.slice(end));
                  requestAnimationFrame(()=>{input.current?.focus();input.current?.setSelectionRange(start+emoji.length,start+emoji.length);});
                }}/>
              <textarea ref={input} rows={1} className="conversation-textarea" disabled={busy || hasFailures}
                aria-label={replyPost ? "Reply" : "Message"} value={postDraft} onChange={event=>setPostDraft(event.target.value)}
                placeholder={replyPost?"Write a reply":attachments.length?"Add an optional comment":"Send a message"}
                onKeyDown={event=>{
                  if (event.key==="Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    if (canSendPost && !busy && !loadingPosts && !hasFailures) sendOrReview();
                  }
                }} />
              <button className="chat-icon chat-send" type="button" disabled={busy || loadingPosts || !selectedConversation || !canSendPost}
                onClick={sendOrReview}>
                <Icon name="send" /><span className="compose-label">{sendLabel}</span>
              </button>
            </div>
          </footer>
        </>}
      </section>}

      {confirmReply&&confirmReply.topic===activeThreadId&&<ShareDialog title="Send to group?" close={()=>setConfirmReply(null)}>
        <p><strong>{selectedCircle?.title}</strong> · {memberList.filter(m=>m.personId!==session.personId).map(m=>m.displayName).join(", ")}</p>
        <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{confirmReply.message}</p>
        {confirmReply.audience!==audienceKey&&<p role="alert">Membership changed. Review your recipients again.</p>}
        <button className="secondary-button" onClick={()=>setConfirmReply(null)}>Keep editing</button>
        <button className="primary-button" disabled={busy||loadingPosts||confirmReply.audience!==audienceKey||
          confirmReply.post!==(replyPost?.postId||"")||confirmReply.message!==postDraft} onClick={()=>{
          audiences.current.set(activeThreadId,audienceKey);
          setConfirmReply(null);void (replyPost&&!attachments.length?createComment(replyPost.postId):createPost());
        }}>Send to group</button>
      </ShareDialog>}
      {modalCircle && <ShareDialog title={modalCircle.title} close={()=>setMemberGroup("")}>
        <p className="conversation-meta">{modalCircle.members.length} {modalCircle.members.length===1?"member":"members"}</p>
        <ul className="member-list" aria-label="Group members">{modalCircle.members.map((member,i)=>
          <li key={member.personId}>
            <span className="chat-avatar" aria-hidden="true" style={memberChipStyle(MEMBER_COLORS[i%MEMBER_COLORS.length])}>{initials(member.displayName||member.personId)}</span>
            <span>{member.displayName || member.personId}{member.personId===session.personId?" (you)":""}</span>
            {member.role==="owner" && <small>Owner</small>}
          </li>)}</ul>
      </ShareDialog>}
      {menu==="settings" && <ShareDialog title="Share options" close={()=>setMenu(null)}>
        <ShareSettings circles={circles} onChanged={refreshGroupAccess} />
      </ShareDialog>}
      {menu==="topics" && selectedCircle && <ShareDialog title="Conversations" close={()=>setMenu(null)}>
        {hint}<div className="chat-menu">{sortedConversations.map(t=><button key={t.conversationId}
          aria-current={t===selectedConversation?"page":undefined} onClick={()=>switchTopic(t)}>{t.title}{unreadBadge(t.unreadCount)}</button>)}
          <button onClick={()=>{setMenu(null);setNewTopicOpen(true);}}><Icon name="plus" />New topic</button>
        </div>
      </ShareDialog>}
      {menu==="options" && selectedCircle && <ShareDialog title={selectedConversation?.title || selectedCircle.title} close={()=>setMenu(null)}>
        <div className="chat-menu">
          <button onClick={()=>setMenu("access")}><Icon name="people" />Group access and notifications</button>
          <button disabled={loadingConversations || loadingPosts} onClick={()=>{setMenu(null);setStatus(null);setListRefresh(v=>v+1);setThreadRefresh(v=>v+1);}}><Icon name="refresh" />Refresh</button>
          {selectedConversation ? <>
            <button onClick={()=>{setMenu(null);setManagementDialog({kind:"conversation-name",conversation:selectedConversation,value:selectedConversation.title});}}><Icon name="edit" />Rename conversation</button>
            {!selectedConversation.origin&&!conversations.some(t=>t.origin?.parent===activeThreadId)&&
              <button className="danger-button" onClick={()=>{setMenu(null);setManagementDialog({kind:"delete-conversation",conversation:selectedConversation});}}>Delete conversation</button>}
          </> : <button onClick={()=>{setMenu(null);setManagementDialog({kind:"group-name",circle:selectedCircle,value:selectedCircle.title});}}><Icon name="edit" />Edit group</button>}
        </div>
      </ShareDialog>}
      {menu==="access" && selectedCircle && <ShareDialog title={selectedCircle.title} close={()=>setMenu(null)}>
        <GroupAccessControls key={selectedCircle.circleId} circle={selectedCircle} personId={session.personId} onChanged={refreshGroupAccess} />
      </ShareDialog>}
      {newTopicOpen && selectedCircle && <ShareDialog title="New topic" busy={busy} close={()=>setNewTopicOpen(false)}>
        {actionFeedback}
         <div className="conversation-create-panel">
           <label className="field">
             <span className="field-label">Topic name</span>
             <input
               className="input"
               value={newConversationTitle}
               onChange={(event) => setNewConversationTitle(event.target.value)}
               placeholder="Example: Reunion planning"
             />
           </label>
           <label className="field">
             <span className="field-label">Opening message (optional)</span>
             <textarea
               className="input conversation-textarea"
               value={initialMessage}
               onChange={(event) => setInitialMessage(event.target.value)}
               placeholder="Start the conversation"
             />
           </label>
           <div className="conversation-toolbar">
             <button className="primary-button" type="button" disabled={busy || !normalize(newConversationTitle)} onClick={() => void createConversation()}>
               Start Topic
             </button>
           </div>
         </div>
      </ShareDialog>}

      {composerOpen ? (
        <div className="conversation-modal-backdrop" role="presentation">
          <div className="conversation-modal conversation-modal-wide" role="dialog" aria-modal="true" aria-label="Add Group">
            {actionFeedback}
            <div className="conversation-modal-head">
              <div>
                <h2>{expanding.length?"Add members":"Add Group"}</h2>
                <p className="conversation-meta">{expanding.length?"Choose more relatives for future messages. Earlier messages stay with the original group.":"Choose who will receive messages in this group."}</p>
              </div>
              <button type="button" className="account-close" aria-label="Close add group modal" onClick={() => void closeComposer()}>
                x
              </button>
            </div>

            {!directory ? (
              directoryFailed ? <div role="alert">Couldn’t load relatives. <button type="button" className="secondary-button"
                onClick={() => setRetryDirectory(n => n + 1)}>Try again</button></div>
                : <p role="status">Loading relatives…</p>
            ) : <>
            <div className="conversation-modal-section">
              <span className="field-label">Recipients</span>
              <div className="conversation-chip-list">
                <span className="conversation-chip conversation-chip-static">You</span>
                {composerRecipients.map((person) => (
                  <span key={person.personId} className="conversation-chip">
                    <span>{person.displayName}</span>
                    {!expanding.includes(person.personId)&&<button type="button" aria-label={`Remove ${person.displayName}`} onClick={() => removeRecipient(person.personId)}>
                      x
                    </button>}
                  </span>
                ))}
              </div>
              {composerGroupMatch ? <p className="conversation-inline-note">This exact member set already exists as &quot;{composerGroupMatch.title}&quot;. Send will reuse that Group.</p> : null}
            </div>

            <div className="conversation-modal-section">
              <div className="conversation-relationship-toolbar">
                <span className="field-label">Add by relationship</span>
                <div className="conversation-side-toggle" role="tablist" aria-label="Family side">
                  {(["both", "maternal", "paternal"] as FamilySideFilter[]).map((side) => (
                    <button
                      key={side}
                      type="button"
                      className={`conversation-side-button${composerSideFilter === side ? " is-active" : ""}`}
                      onClick={() => setComposerSideFilter(side)}
                    >
                      {side === "both" ? "Both" : side === "maternal" ? "Maternal" : "Paternal"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="conversation-relationship-pills">
                {relationshipPills.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    className="conversation-preset-pill"
                    disabled={option.applicablePersonIds.length === 0}
                    onClick={() => applyRelationship(option.applicablePersonIds, option.label)}
                  >
                    <span>{option.label}</span>
                    <strong>{option.applicablePersonIds.length}</strong>
                  </button>
                ))}
              </div>
            </div>

            <div className="conversation-modal-section">
              <label className="field">
                <span className="field-label">Add people individually</span>
                <input
                  className="input"
                  type="search"
                  value={composerSearch}
                  onChange={(event) => setComposerSearch(event.target.value)}
                  placeholder="Search relatives"
                />
              </label>
              <div className="conversation-people-results">
                {!hasComposerSearch ? <p className="empty-state">Type a name to search relatives.</p> : null}
                {hasComposerSearch && filteredPeople.length === 0 ? <p className="empty-state">No relatives match that search.</p> : null}
                {hasComposerSearch ? filteredPeople.map((person) => {
                  const selected = composerRecipientIds.includes(person.personId);
                  return (
                    <div key={person.personId} className={`conversation-person-row${selected ? " is-selected" : ""}`}>
                      <span>{person.displayName}</span>
                      <button disabled={expanding.includes(person.personId)} className="secondary-button" type="button" onClick={() => toggleRecipient(person.personId)}>
                        {expanding.includes(person.personId)?"Included":selected ? "Remove" : "Add"}
                      </button>
                    </div>
                  );
                }) : null}
              </div>
            </div>

            <div className="conversation-modal-section">
              <button type="button" className="secondary-button conversation-advanced-toggle" onClick={() => setComposerAdvancedOpen((current) => !current)}>
                {composerAdvancedOpen ? "Hide options" : "More options"}
              </button>
              {composerAdvancedOpen ? (
                <div className="conversation-advanced-grid">
                  <label className="field">
                    <span className="field-label">Group name (optional)</span>
                    <input className="input" value={composerGroupTitle} onChange={(event) => setComposerGroupTitle(event.target.value)} placeholder={composerAutoGroupTitle || "Family Group"} />
                  </label>
                  <label className="field">
                    <span className="field-label">Description (optional)</span>
                    <textarea className="input conversation-description-input" value={composerDescription} onChange={(event) => setComposerDescription(event.target.value)} placeholder="Optional Group description" />
                  </label>
                </div>
              ) : null}
            </div>

            <div className="conversation-modal-actions">
              <button className="secondary-button" type="button" onClick={() => void closeComposer()}>
                Cancel
              </button>
              <button className="primary-button" type="button" disabled={busy || !canCreateGroup} onClick={() => void createGroupFromComposer()}>
                {expanding.length?"Open expanded group":"Add Group"}
              </button>
            </div>
            </>}
          </div>
        </div>
      ) : null}

      {tagDialog && <PhotoMemories {...tagDialog} close={()=>setTagDialog(null)} saved={result=>{
        setPosts(current=>current.map(post=>post.postId===tagDialog.postId&&post.media
          ? {...post,media:{...post.media,...result.media,taggedPeople:result.taggedPeople}} : post));
      }}/>}

      {managementDialog ? (
        <div className="conversation-modal-backdrop" role="presentation">
          <div className="conversation-modal" role="dialog" aria-modal="true" aria-label="Manage Share item">
            {actionFeedback}
            <div className="conversation-modal-head">
              <div>
                <h2>
                  {managementDialog.kind === "group-name"
                    ? "Edit Group"
                    : managementDialog.kind === "conversation-name"
                      ? "Edit Thread"
                      : "Delete Thread"}
                </h2>
                <p className="conversation-meta">
                  {managementDialog.kind === "delete-conversation"
                    ? "This removes the thread from the active list and preserves its history."
                    : "Change the name shown in Share."}
                </p>
              </div>
              <button type="button" className="account-close" aria-label="Close management modal" onClick={() => setManagementDialog(null)}>
                x
              </button>
            </div>

            {managementDialog.kind === "group-name" || managementDialog.kind === "conversation-name" ? (
              <label className="field">
                <span className="field-label">{managementDialog.kind === "group-name" ? "Group name" : "Thread name"}</span>
                <input
                  className="input"
                  value={managementDialog.value}
                  onChange={(event) => setManagementDialog({ ...managementDialog, value: event.target.value })}
                  autoFocus
                />
              </label>
            ) : (
              <p className="conversation-delete-copy">
                Delete &quot;{managementDialog.conversation.title}&quot;?
              </p>
            )}

            <div className="conversation-modal-actions">
              <button className="secondary-button" type="button" disabled={busy} onClick={() => setManagementDialog(null)}>
                Cancel
              </button>
              {managementDialog.kind === "group-name" ? (
                <button className="primary-button" type="button" disabled={busy || !normalize(managementDialog.value)} onClick={() => void saveGroupName()}>
                  Save
                </button>
              ) : managementDialog.kind === "conversation-name" ? (
                <button className="primary-button" type="button" disabled={busy || !normalize(managementDialog.value)} onClick={() => void saveConversationName()}>
                  Save
                </button>
              ) : (
                <button className="danger-button" type="button" disabled={busy} onClick={() => void deleteConversation()}>
                  Delete Thread
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
