import SupabaseTextUploader from "@/app/components/SupaseTextUploader";
import ResumeChat from "@/app/components/ResumeChat";

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold">Resume Toolkit</h1>
            <p className="text-sm text-muted-foreground">Upload, inspect and chat with your resume to get instant feedback.</p>
          </div>

          <div className="hidden sm:flex items-center gap-3">
            <div className="text-xs text-muted-foreground">Powered by</div>
            <div className="px-3 py-1 rounded-full bg-linear-to-r from-emerald-400 to-teal-500 text-white text-xs font-medium">AI Resume Assistant</div>
          </div>
        </header>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <aside className="lg:col-span-1 space-y-4">
            <div className="p-4 rounded-lg border bg-white shadow-sm">
              <h2 className="text-sm font-medium mb-2">Upload Resume</h2>
              <p className="text-xs text-muted-foreground mb-3">Add a resume (pdf / docs) and we&apos;ll index it so the assistant can answer questions about it.</p>
              <SupabaseTextUploader />
            </div>

            <div className="p-4 rounded-lg border bg-white shadow-sm">
              <h3 className="text-sm font-medium">Tips</h3>
              <ul className="mt-2 text-xs text-muted-foreground space-y-1">
                <li>• Ask specific questions like “improve my summary” or “optimize for backend roles”.</li>
                <li>• Use the Clear button inside the chat to reset the conversation.</li>
                <li>• Keep the resumeId prop (above) updated after uploading a new resume.</li>
              </ul>
            </div>
          </aside>

          <div className="lg:col-span-2">
            <div className="p-4 rounded-lg border bg-white shadow-sm">
              <h2 className="text-sm font-medium mb-4">Chat with your resume</h2>
              <ResumeChat resumeId="resumeId" />
            </div>

            <footer className="mt-4 text-xs text-muted-foreground">Tip: press <span className="font-medium">Enter</span> to send a message. The assistant keeps context per session.</footer>
          </div>
        </section>
      </div>
    </main>
  );
}
