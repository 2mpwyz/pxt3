import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, AudioLines, BadgeCheck, Heart, LockKeyhole, Mic2 } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";

interface HomePageProps {
  displayName?: string;
}

const waveform = [18, 30, 22, 42, 28, 54, 34, 66, 38, 50, 25, 44, 72, 36, 56, 30, 48, 70, 34, 54, 25, 42, 62, 32, 50, 24, 40, 58, 28, 44, 20, 34];

const values = [
  {
    icon: LockKeyhole,
    title: "Privacy with purpose",
    description: "Personal conversations deserve care. Life Journey Podcast is designed around individual listening, not public feeds, rankings, or a directory of guests.",
  },
  {
    icon: BadgeCheck,
    title: "Your story remains yours",
    description: "Your words and creative work matter. Sharing a conversation should not mean giving up ownership of your story or your copyright.",
  },
  {
    icon: Heart,
    title: "Share at your own pace",
    description: "Bring your whole self to the conversation. You choose what feels right to share, and your voice does not need to be polished to be worth hearing.",
  },
];

const HomePage = ({ displayName = "there" }: HomePageProps) => (
  <div className="min-h-screen bg-[#f7f5f0] text-[#17212d]">
    <section className="relative isolate overflow-hidden bg-[#162233] text-white">
      <div className="absolute -right-24 -top-28 -z-10 h-[30rem] w-[30rem] rounded-full bg-[#b67b55]/20 blur-3xl" />
      <div className="absolute -bottom-40 -left-20 -z-10 h-[28rem] w-[28rem] rounded-full bg-[#638879]/20 blur-3xl" />
      <div className="container grid gap-14 py-20 sm:py-24 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:gap-16 lg:py-28">
        <div className="max-w-2xl">
          <Badge className="mb-7 border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-[#f2d6bc] hover:bg-white/10">
            <AudioLines className="mr-2 h-4 w-4" /> Life Journey Podcast
          </Badge>
          <p className="mb-3 text-sm font-medium uppercase tracking-[0.22em] text-white/65">A conversation made personal</p>
          <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Your story. <span className="text-[#e3b895]">Your voice.</span> Your journey.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-white/75">
            Welcome, {displayName}. Life Journey Podcast is a thoughtful space for honest conversations, meaningful stories, and the people behind them.
          </p>
          <p className="mt-4 max-w-xl text-base leading-7 text-white/65">
            You are more than a recording. Your story belongs to you, and sharing it should always be a choice.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-12 rounded-full bg-[#e3b895] px-6 text-[#17212d] hover:bg-[#edc9aa]">
              <Link to="/login?returnTo=%2Fpodcasts">
                Sign in to continue <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 rounded-full border-white/25 bg-white/5 px-6 text-white hover:bg-white/10 hover:text-white">
              <a href="#our-values">
                What matters here <ArrowDown className="ml-2 h-4 w-4" />
              </a>
            </Button>
          </div>
          <p className="mt-5 text-xs leading-5 text-white/50">A personal listening experience, designed around your story—not public discovery.</p>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          <div className="absolute -inset-5 rounded-[2rem] border border-white/10" />
          <Card className="relative overflow-hidden rounded-[1.5rem] border-white/10 bg-[#202f40]/90 text-white shadow-2xl shadow-black/20 backdrop-blur">
            <CardContent className="p-7 sm:p-9">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e3b895]/15 text-[#e3b895]">
                    <Mic2 className="h-6 w-6" />
                  </div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#e3b895]">A space for your voice</p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight">Listen without the noise.</h2>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70">
                  <span className="h-2 w-2 rounded-full bg-[#9ac2a8]" /> Made for meaningful stories
                </div>
              </div>
              <div aria-hidden="true" className="mt-12 flex h-20 items-center justify-center gap-1.5 overflow-hidden rounded-2xl border border-white/10 bg-[#172434] px-5">
                {waveform.map((height, index) => (
                  <span key={index} className="w-1.5 rounded-full bg-gradient-to-t from-[#a36f51] to-[#e3b895] opacity-90" style={{ height: `${height}%` }} />
                ))}
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
                <div>
                  <p className="font-medium">Your story, on your terms</p>
                  <p className="mt-1 text-sm text-white/55">A little more space to be yourself.</p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e3b895] text-[#17212d]">
                  <AudioLines className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
          <div className="absolute -bottom-5 -left-4 hidden items-center gap-3 rounded-2xl border border-white/10 bg-[#f7f5f0] px-4 py-3 text-[#17212d] shadow-xl sm:flex">
            <LockKeyhole className="h-5 w-5 text-[#638879]" />
            <span className="text-sm font-medium">Personal by design</span>
          </div>
        </div>
      </div>
    </section>

    <section id="our-values" className="scroll-mt-20 px-4 py-20 sm:px-6 lg:py-24">
      <div className="container max-w-6xl">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#9b674a]">What should matter in every conversation</p>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Good stories need trust.</h2>
          <p className="mt-4 text-lg leading-7 text-[#59616a]">We want every guest to feel respected, heard, and free to show up as themselves.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {values.map(({ icon: Icon, title, description }) => (
            <Card key={title} className="h-full rounded-2xl border-[#e8e2d9] bg-white shadow-sm">
              <CardContent className="p-7">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-[#f3ebe3] text-[#9b674a]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#626a72]">{description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>

    <section className="px-4 pb-20 sm:px-6 lg:pb-24">
      <div className="container max-w-6xl">
        <div className="grid gap-10 rounded-[2rem] bg-[#e9e2d8] p-7 sm:p-10 lg:grid-cols-[.8fr_1.2fr] lg:items-center lg:p-14">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#9b674a]">A personal listening experience</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight">A story is not just content. It belongs to someone.</h2>
          </div>
          <div className="space-y-4 text-[#4e5861]">
            <p className="leading-7">Our aim is to respect your authorship: taking part in a conversation does not, by itself, transfer copyright in your original contributions.</p>
            <p className="leading-7">Any broader permission to publish or distribute an interview should be discussed separately. Share at your own pace, and only what feels right to you.</p>
            <p className="flex items-start gap-3 pt-2 text-sm font-medium text-[#263544]">
              <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-[#638879]" />
              Our intended model is personal listening, with clear permission before sharing your story more widely.
            </p>
          </div>
        </div>
      </div>
    </section>

    <footer className="border-t border-[#e6dfd6] bg-[#f7f5f0] px-4 py-8 sm:px-6">
      <div className="container flex flex-col gap-4 text-sm text-[#626a72] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 font-semibold text-[#17212d]">
          <AudioLines className="h-5 w-5 text-[#9b674a]" /> Life Journey Podcast
        </div>
        <p>Your voice matters. Your story stays yours.</p>
        <nav aria-label="Legal" className="flex gap-5">
          <Link to="/privacy" className="transition-colors hover:text-[#17212d]">Privacy</Link>
          <Link to="/terms" className="transition-colors hover:text-[#17212d]">Terms</Link>
        </nav>
      </div>
    </footer>
  </div>
);

export default HomePage;
