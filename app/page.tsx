import { ChatAssistant } from "@/components/chat-assistant";
import { IntakeForm } from "@/components/intake-form";
import { RedactionStudio } from "@/components/redaction-studio";
import { WorkflowBoard } from "@/components/workflow-board";

export default function HomePage() {
  return (
    <main className="shell">
      <section className="hero">
        <div className="hero-grid">
          <div className="stack">
            <div className="eyebrow">AI-assisted records portal</div>
            <h1>Publish one assistant for residents and one workflow for staff.</h1>
            <p>
              This starter shows how a public-facing AI agent can search site content, answer questions, and hand users into a structured Right-to-Know intake flow with uploads, routing, approval, and redaction.
            </p>
            <div className="actions">
              <a className="btn" href="#assistant">
                Explore assistant
              </a>
              <a className="btn-secondary" href="#workflow">
                View workflow
              </a>
            </div>
          </div>

          <div className="card stack">
            <div className="stat-row">
              <div className="metric">
                <span className="small">Public entry point</span>
                <strong>1</strong>
                <span className="small">Chat widget and request form</span>
              </div>
              <div className="metric">
                <span className="small">Review stages</span>
                <strong>3</strong>
                <span className="small">Department, solicitor, fulfillment</span>
              </div>
            </div>
            <div className="divider" />
            <div className="chip-row">
              <span className="chip">Website search</span>
              <span className="chip">Link answers</span>
              <span className="chip">Document uploads</span>
              <span className="chip">Routing rules</span>
              <span className="chip">PDF redaction</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="assistant">
        <ChatAssistant />
      </section>

      <section className="section">
        <IntakeForm />
      </section>

      <section className="section" id="workflow">
        <WorkflowBoard />
      </section>

      <section className="section">
        <RedactionStudio />
      </section>

      <p className="footer-note">
        This is an MVP foundation. Production rollout should add authentication, database persistence, storage, detailed permissions, audit logs, and hardened PDF processing.
      </p>
    </main>
  );
}
