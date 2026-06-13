import { useEffect, useState, useCallback, useRef } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  ShieldCheck,
  ShieldOff,
  ExternalLink,
  RefreshCw,
  Terminal,
} from "lucide-react";
import { api, type OAuthProvider } from "@/lib/api";
import { Button } from "@nous-research/ui/ui/components/button";
import { CopyButton } from "@nous-research/ui/ui/components/command-block";
import { Spinner } from "@nous-research/ui/ui/components/spinner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@nous-research/ui/ui/components/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { OAuthLoginModal } from "@/components/OAuthLoginModal";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

interface Props {
  onError?: (msg: string) => void;
  onSuccess?: (msg: string) => void;
}

function formatExpiresAt(
  expiresAt: string | null | undefined,
  expiresInTemplate: string,
): string | null {
  if (!expiresAt) return null;
  try {
    const dt = new Date(expiresAt);
    if (Number.isNaN(dt.getTime())) return null;
    const now = Date.now();
    const diff = dt.getTime() - now;
    if (diff < 0) return "expired";
    const mins = Math.floor(diff / 60_000);
    if (mins < 60) return expiresInTemplate.replace("{time}", `${mins}m`);
    const hours = Math.floor(mins / 60);
    if (hours < 24) return expiresInTemplate.replace("{time}", `${hours}h`);
    const days = Math.floor(hours / 24);
    return expiresInTemplate.replace("{time}", `${days}d`);
  } catch {
    return null;
  }
}

function providerMark(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const initials = words.slice(0, 2).map((word) => word[0]).join("");
  return (initials || name.slice(0, 2)).toUpperCase();
}

export function OAuthProvidersCard({ onError, onSuccess }: Props) {
  const [providers, setProviders] = useState<OAuthProvider[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loginFor, setLoginFor] = useState<OAuthProvider | null>(null);
  const [disconnectTarget, setDisconnectTarget] =
    useState<OAuthProvider | null>(null);
  const { t } = useI18n();

  const onErrorRef = useRef(onError);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const refresh = useCallback(() => {
    setLoading(true);
    api
      .getOAuthProviders()
      .then((resp) => setProviders(resp.providers))
      .catch((e) => onErrorRef.current?.(`Failed to load providers: ${e}`))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleDisconnect = async (provider: OAuthProvider) => {
    setBusyId(provider.id);
    setDisconnectTarget(null);
    try {
      await api.disconnectOAuthProvider(provider.id);
      onSuccess?.(`${provider.name} ${t.oauth.disconnect.toLowerCase()}ed`);
      refresh();
    } catch (e) {
      onError?.(`${t.oauth.disconnect} failed: ${e}`);
    } finally {
      setBusyId(null);
    }
  };

  const connectedCount =
    providers?.filter((p) => p.status.logged_in).length ?? 0;
  const totalCount = providers?.length ?? 0;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border/70 bg-card/60">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center border border-border bg-background/60 text-text-secondary">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-base">
                {t.oauth.providerLogins}
              </CardTitle>
              <CardDescription className="mt-1">
                {t.oauth.description
                  .replace("{connected}", String(connectedCount))
                  .replace("{total}", String(totalCount))}
              </CardDescription>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="border border-border bg-background/50 px-2.5 py-1 text-xs text-text-secondary">
              <span className="tabular-nums text-foreground">
                {connectedCount}
              </span>
              <span className="text-text-tertiary"> / {totalCount}</span>
            </div>
            <Button
              ghost
              size="icon"
              className="text-muted-foreground hover:text-foreground"
              onClick={refresh}
              disabled={loading}
              aria-label={t.common.refresh}
            >
              {loading ? <Spinner /> : <RefreshCw />}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-3 sm:p-4">
        {loading && providers === null && (
          <div className="flex items-center justify-center py-8">
            <Spinner className="text-xl text-primary" />
          </div>
        )}
        {providers && providers.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {t.oauth.noProviders}
          </p>
        )}

        <div className="grid gap-2">
          {providers?.map((p) => {
            const expiresLabel = formatExpiresAt(
              p.status.expires_at,
              t.oauth.expiresIn,
            );
            const isBusy = busyId === p.id;
            const connected = p.status.logged_in;
            const expired = expiresLabel === "expired";
            const hasError = Boolean(p.status.error);

            return (
              <section
                key={p.id}
                className={cn(
                  "grid gap-3 border px-3 py-3 transition-colors sm:grid-cols-[1fr_auto] sm:items-center sm:px-4",
                  connected
                    ? "border-success/35 bg-success/5"
                    : "border-border bg-background/35 hover:border-foreground/20",
                  hasError && "border-destructive/50 bg-destructive/5",
                )}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className={cn(
                      "grid h-10 w-10 shrink-0 place-items-center border font-mono-ui text-xs font-semibold",
                      connected
                        ? "border-success/40 bg-success/10 text-success"
                        : "border-border bg-card text-text-secondary",
                      hasError &&
                        "border-destructive/50 bg-destructive/10 text-destructive",
                    )}
                  >
                    {providerMark(p.name)}
                  </div>

                  <div className="grid min-w-0 gap-1.5">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {p.name}
                      </span>

                      {connected ? (
                        <Badge tone="success" className="gap-1 text-xs">
                          <CheckCircle2 className="h-3 w-3" />
                          {t.oauth.connected}
                        </Badge>
                      ) : (
                        <Badge tone="outline" className="gap-1 text-xs">
                          <ShieldOff className="h-3 w-3" />
                          {t.oauth.flowLabels[p.flow]}
                        </Badge>
                      )}

                      {expired && (
                        <Badge tone="destructive" className="gap-1 text-xs">
                          <AlertTriangle className="h-3 w-3" />
                          {t.oauth.expired}
                        </Badge>
                      )}

                      {expiresLabel && !expired && (
                        <Badge tone="outline" className="gap-1 text-xs">
                          <Clock3 className="h-3 w-3" />
                          {expiresLabel}
                        </Badge>
                      )}
                    </div>

                    {connected && p.status.token_preview && (
                      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-secondary">
                        <code className="min-w-0 truncate font-mono-ui">
                          {p.status.token_preview}
                        </code>
                        {p.status.source_label && (
                          <span className="text-text-tertiary">
                            {p.status.source_label}
                          </span>
                        )}
                      </div>
                    )}

                    {!connected && (
                      <div className="grid min-w-0 gap-1">
                        <span className="text-xs text-text-secondary">
                          {t.oauth.notConnected.split("{command}")[0].trimEnd()}
                          {t.oauth.notConnected.split("{command}")[1] ?? ""}
                        </span>

                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <code className="min-w-0 max-w-full truncate border border-border/60 bg-card/50 px-2 py-1 font-courier text-xs text-text-secondary">
                            {p.cli_command}
                          </code>

                          <CopyButton
                            text={p.cli_command}
                            label={t.oauth.cli}
                            copiedLabel={t.oauth.copied}
                          />
                        </div>
                      </div>
                    )}

                    {p.status.error && (
                      <span className="text-xs text-destructive">
                        {p.status.error}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5 sm:justify-start">
                  {p.docs_url && (
                    <a
                      href={p.docs_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex"
                      title={`Open ${p.name} docs`}
                    >
                      <Button ghost size="icon">
                        <ExternalLink />
                      </Button>
                    </a>
                  )}
                  {!connected && p.flow !== "external" && (
                    <Button
                      size="sm"
                      className="uppercase"
                      onClick={() => setLoginFor(p)}
                    >
                      {t.oauth.login}
                    </Button>
                  )}
                  {connected && p.flow !== "external" && (
                    <Button
                      size="sm"
                      outlined
                      className="uppercase"
                      onClick={() => setDisconnectTarget(p)}
                      disabled={isBusy}
                      prefix={isBusy ? <Spinner /> : undefined}
                    >
                      {t.oauth.disconnect}
                    </Button>
                  )}
                  {connected && p.flow === "external" && (
                    <span className="inline-flex items-center gap-1 px-2 text-xs italic text-text-tertiary">
                      <Terminal className="h-3 w-3" />
                      {t.oauth.managedExternally}
                    </span>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </CardContent>
      {loginFor && (
        <OAuthLoginModal
          provider={loginFor}
          onClose={() => {
            setLoginFor(null);
            refresh();
          }}
          onSuccess={(msg) => onSuccess?.(msg)}
          onError={(msg) => onError?.(msg)}
        />
      )}
      <ConfirmDialog
        open={disconnectTarget !== null}
        onCancel={() => setDisconnectTarget(null)}
        onConfirm={() => {
          if (disconnectTarget) void handleDisconnect(disconnectTarget);
        }}
        title={`${t.oauth.disconnect} ${disconnectTarget?.name ?? ""}?`}
        description={`This will remove the stored OAuth tokens for ${disconnectTarget?.name ?? "this provider"}. You will need to re-authenticate to use it again.`}
        destructive
        confirmLabel={t.oauth.disconnect}
      />
    </Card>
  );
}
