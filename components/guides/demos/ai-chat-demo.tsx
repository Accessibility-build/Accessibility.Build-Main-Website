"use client"

import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react"
import { Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-ai-chat: the announce-on-complete pattern
 * from section 2, against a live region that receives every token and a reply
 * that takes focus. Replies are scripted: there is no model and no request.
 */
export function AiChatDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Chat, Built Two Ways"
      intro={
        <>
          <p>
            The replies here are <strong>scripted</strong>: there is no AI model
            behind them, and nothing you type is sent anywhere. What is real is
            how they arrive, one word at a time, and what that does to a live
            region and to your focus. The first version follows{" "}
            <a href="#streaming" className={demoLink}>
              section 2
            </a>{" "}
            and{" "}
            <a href="#focus-management" className={demoLink}>
              section 4
            </a>{" "}
            of this guide. The second does what feels natural until you listen
            to it.
          </p>
          <p>
            The log counts how many times the live region changed for one reply.
            Each change is something a screen reader is asked to speak. If you
            have one running, the broken version is noisy, and only starts when
            you send a message.
          </p>
        </>
      }
      steps={[
        <>
          Tab to <strong>Message the assistant</strong> and press{" "}
          <kbd>Enter</kbd> to send the question that is already there.
        </>,
        <>
          While the reply is arriving, start typing your next message.
        </>,
        <>When it finishes, read the count in the log.</>,
        <>
          Send your message, then try to reach <strong>Stop</strong> with the
          keyboard and cut the reply short.
        </>,
      ]}
      versions={[
        {
          id: "announce-once",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>The words stream on screen and are announced once, at the end.</strong>{" "}
              The conversation is an ordinary list. A separate, visually hidden{" "}
              <code>aria-live=&quot;polite&quot;</code> region does the talking.
            </>
          ),
          stage: <AnnounceOnceStage />,
          keyboard: [
            <>
              Focus stays in the message box while the reply arrives, so you can
              write the next message without waiting.
            </>,
            <>
              <strong>Stop generating</strong> is a real button, two Tabs from
              the message box for as long as the reply is arriving. When it goes, focus
              returns to the message box only if it was on that button.
            </>,
            <>
              <strong>Go to latest response</strong> moves focus to the newest
              reply. It is the one thing here that does, because you asked.
            </>,
          ],
          screenReader: [
            <>
              After you send: &ldquo;Assistant is responding&rdquo;. Then
              nothing while the words come in. Then the whole reply, in
              sentences, because it is short enough to read out.
            </>,
            <>
              Both announcements are polite, so they typically wait for a pause
              in what you are hearing or typing.
            </>,
            <>
              In the list, every message starts with &ldquo;You said&rdquo; or
              &ldquo;Assistant said&rdquo;, so the conversation still makes sense
              without its colors and sides.
            </>,
          ],
          note: (
            <>
              <strong>A longer reply needs a shorter announcement.</strong> These
              are a few sentences, so the region gets the full text. For anything
              longer, announce &ldquo;Response complete&rdquo; and let people
              read it in the list at their own pace.
            </>
          ),
        },
        {
          id: "token-flood",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>The reply streams straight into a live region, broken on purpose.</strong>{" "}
              It runs in a sandboxed frame. The conversation itself is the live
              region, every word changes it, and the reply also takes focus when
              it starts.
            </>
          ),
          stage: <TokenFloodStage />,
          keyboard: [
            <>
              Focus jumps out of the message box as soon as the reply starts.
              What you type next goes nowhere.
            </>,
            <>
              <strong>Stop</strong> is a <code>&lt;span&gt;</code> with a click
              handler. <kbd>Tab</kbd> goes past it, so from the keyboard you have
              to sit the reply out.
            </>,
            <>
              Getting back to the message box is up to you, after every single
              reply.
            </>,
          ],
          screenReader: [
            <>
              The live region changes once for every word. What that sounds like
              varies: some screen readers speak the pieces, others start the
              message again and again. Neither arrives as sentences.
            </>,
            <>
              Focus lands on the reply before it has any words in it, so the
              jump itself typically tells you next to nothing.
            </>,
            <>
              Nothing in the text says who is speaking. Only the color and the
              side tell the two apart.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations for this version, before or after a reply. The live
              region is valid markup. A scan has no way to know that it changed
              fifty times in a few seconds, which is why the guide asks you to{" "}
              <a href="#checklist" className={demoLink}>
                send a message and listen
              </a>
              .
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: silent stream, one polite announcement, focus left alone.    */
/* ------------------------------------------------------------------------ */

const WORD_MS = 130

const REPLIES = [
  "This reply is scripted, so it is the same whatever you type. The words appear here one by one for anyone looking, and the live region stays quiet. When the last word lands, the whole reply is sent to the region once. Your focus has not moved, so keep typing.",
  "Still scripted. If you wanted to cut this short, Stop generating is right beside the message box, and it is an ordinary button. Use it and the region says that the response stopped. The part you already had stays in the conversation, so nothing you were reading disappears.",
]

type Message = { id: number; from: "user" | "assistant"; text: string; stopped?: boolean }

const GREETING: Message = {
  id: 0,
  from: "assistant",
  text: "Hello. I am a scripted example, not an AI. Send anything to see how a reply arrives.",
}

const shorten = (text: string) => (text.length > 60 ? `${text.slice(0, 60).trimEnd()}…` : text)

function AnnounceOnceStage() {
  const log = useDemoLog()
  const id = useId()
  const statusRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const latestRef = useRef<HTMLLIElement>(null)
  const composerRef = useRef<HTMLTextAreaElement>(null)
  const stopRef = useRef<HTMLButtonElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const turn = useRef(0)
  const atBottom = useRef(true)
  const changes = useRef({ region: 0, screen: 0 })
  const [messages, setMessages] = useState<Message[]>([GREETING])
  const [draft, setDraft] = useState("How do I center a div?")
  const [streaming, setStreaming] = useState(false)

  useEffect(() => () => window.clearInterval(timer.current), [])

  // Count real changes: to the live region, and to the visible conversation.
  useEffect(() => {
    const region = statusRef.current
    const screen = scrollRef.current
    if (!region || !screen) return
    const onRegion = new MutationObserver(() => {
      const text = region.textContent ?? ""
      if (!text) return
      changes.current.region += 1
      log(`Live region changed to “${shorten(text)}” Focus is on ${describeElement(document.activeElement)}.`)
    })
    const onScreen = new MutationObserver(() => {
      changes.current.screen += 1
      // Follow the reply only for somebody who is already at the bottom.
      if (atBottom.current) screen.scrollTop = screen.scrollHeight
    })
    const options = { childList: true, characterData: true, subtree: true }
    onRegion.observe(region, options)
    onScreen.observe(screen, options)
    return () => {
      onRegion.disconnect()
      onScreen.disconnect()
    }
  }, [log])

  const announce = (message: string) => {
    const region = statusRef.current
    if (!region) return
    // Clear first, so the same words twice still count as a change.
    region.textContent = ""
    requestAnimationFrame(() => {
      region.textContent = message
    })
  }

  const updateReply = (patch: Partial<Message>) =>
    setMessages((prev) => prev.map((m, i) => (i === prev.length - 1 ? { ...m, ...patch } : m)))

  const finish = (announcement: string) => {
    window.clearInterval(timer.current)
    // Stop is about to go. Move focus only if it would go with it.
    if (document.activeElement === stopRef.current) composerRef.current?.focus()
    setStreaming(false)
    announce(announcement)
    window.setTimeout(() => {
      const { region, screen } = changes.current
      log(`For this reply the text on screen changed ${screen} times and the live region changed ${region} times.`)
    }, 100)
  }

  const send = () => {
    const text = draft.trim()
    if (streaming) {
      announce("Still responding. Your message is kept.")
      return
    }
    if (!text) return
    const reply = REPLIES[turn.current % REPLIES.length]
    const words = reply.split(" ")
    const key = turn.current * 2 + 1
    turn.current += 1
    changes.current = { region: 0, screen: 0 }
    atBottom.current = true
    setMessages((prev) => [...prev, { id: key, from: "user", text }, { id: key + 1, from: "assistant", text: "" }])
    setDraft("")
    setStreaming(true)
    announce("Assistant is responding.")
    let shown = 0
    timer.current = window.setInterval(() => {
      shown += 1
      updateReply({ text: words.slice(0, shown).join(" ") })
      if (shown === words.length) finish(`Assistant said: ${reply}`)
    }, WORD_MS)
  }

  const stop = () => {
    updateReply({ stopped: true })
    finish("Response stopped.")
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    send()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter that confirms an input method's suggestion is not a send. Safari ends
    // the composition before this event, and only keyCode 229 gives it away.
    const composing = event.nativeEvent.isComposing || event.keyCode === 229
    if (event.key === "Enter" && !event.shiftKey && !composing) {
      event.preventDefault()
      send()
    }
  }

  const onScroll = useCallback(() => {
    const box = scrollRef.current
    if (box) atBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < 24
  }, [])

  return (
    <ExamplePage label="Example chat, scripted replies">
      {/* Not a live region: it changes with every word and says nothing. */}
      <div
        ref={scrollRef}
        role="group"
        aria-label="Conversation"
        tabIndex={0}
        onScroll={onScroll}
        className={cn("relative mt-3 h-72 overflow-y-auto rounded-md border border-slate-300 p-3 dark:border-slate-700", demoFocus)}
      >
        <ol className="space-y-3 text-sm">
          {messages.map((m, i) => (
            <li
              key={m.id}
              ref={i === messages.length - 1 ? latestRef : undefined}
              tabIndex={-1}
              className={cn(
                "w-fit max-w-[85%] rounded-lg px-3 py-2 focus:outline focus:outline-2 focus:outline-blue-600 dark:focus:outline-blue-400",
                m.from === "user"
                  ? "ml-auto bg-blue-700 text-white"
                  : "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100",
              )}
            >
              <span className="sr-only">{m.from === "user" ? "You said: " : "Assistant said: "}</span>
              <span className="[overflow-wrap:anywhere]">{m.text || "…"}</span>
              {m.stopped ? <span className="italic"> (stopped)</span> : null}
            </li>
          ))}
        </ol>
      </div>

      <div ref={statusRef} aria-live="polite" className="sr-only" />

      <form onSubmit={onSubmit} className="mt-4">
        <label htmlFor={`${id}-composer`} className="block text-sm font-medium">
          Message the assistant
        </label>
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          Enter sends. Shift and Enter adds a line.
        </p>
        <Textarea
          ref={composerRef}
          id={`${id}-composer`}
          rows={2}
          aria-describedby={`${id}-hint`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          className="mt-1 min-h-0 dark:bg-slate-950"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <Button type="submit">Send</Button>
          {/* Keeps its place when hidden, so nothing moves as replies start and end. */}
          <Button ref={stopRef} type="button" variant="outline" onClick={stop} className={streaming ? undefined : "invisible"}>
            <Square aria-hidden="true" />
            Stop generating
          </Button>
          <Button type="button" variant="outline" onClick={() => latestRef.current?.focus()} className="sm:ml-auto">
            Go to latest response
          </Button>
        </div>
      </form>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: every word is an announcement, and the reply grabs you. */
/* ------------------------------------------------------------------------ */

const BROKEN_REPLY =
  "This reply is scripted, so it is the same whatever you type. Every word that arrives changes a live region, and each change is one more thing a screen reader is asked to speak. Your focus was moved here when the reply started, so anything you are typing now is going nowhere."

const BROKEN_BODY = `
<div class="page">
  <h3>Example chat, scripted replies</h3>
  <div class="chat" id="chat" role="log" aria-live="polite" aria-label="Conversation" tabindex="0">
    <div class="bubble">Hello. I am a scripted example, not an AI. Send anything to see how a reply arrives.</div>
  </div>
  <label for="box">Message the assistant</label>
  <textarea id="box" rows="2">How do I center a div?</textarea>
  <div class="actions">
    <button type="button" class="btn primary" id="send">Send</button>
    <span class="stop" id="stop">■ Stop</span>
  </div>
</div>
`

const BROKEN_CSS = `
.chat { position: relative; height: 288px; overflow-y: auto; display: flex; flex-direction: column; align-items: flex-start; gap: 12px;
  margin-top: 12px; padding: 12px; border: 1px solid var(--line); border-radius: 6px; font-size: 14px; }
.bubble { flex-shrink: 0; max-width: 85%; padding: 8px 12px; border-radius: 8px; background: var(--surface); border: 1px solid var(--line); overflow-wrap: anywhere; }
.bubble.mine { align-self: flex-end; background: #1d4ed8; border-color: #1d4ed8; color: #ffffff; }
.actions { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
.stop { visibility: hidden; padding: 8px 16px; border: 1px solid var(--control); border-radius: 6px; font-weight: 600; cursor: pointer; }
.stop.on { visibility: visible; }
`

const BROKEN_SCRIPT = `
(function () {
  var words = ${JSON.stringify(BROKEN_REPLY)}.split(" ");
  var chat = document.getElementById("chat");
  var box = document.getElementById("box");
  var stop = document.getElementById("stop");
  var timer = null;
  var changes = 0;
  var lost = 0;

  // The log gets the first few changes and then the total, or it would flood too.
  new MutationObserver(function () {
    // The empty bubble is not worth counting: nothing to say yet.
    if (!timer || !chat.lastElementChild.textContent) return;
    changes += 1;
    if (changes <= 3) demoLog("Live region change " + changes + ": \\u201c" + chat.lastElementChild.textContent + "\\u201d");
  }).observe(chat, { childList: true, characterData: true, subtree: true });

  function bubble(text, mine) {
    var el = document.createElement("div");
    el.className = mine ? "bubble mine" : "bubble";
    el.textContent = text;
    chat.appendChild(el);
    chat.scrollTop = chat.scrollHeight;
    return el;
  }

  function finish(how) {
    clearInterval(timer);
    stop.classList.remove("on");
    // Let the observer see the last word before the total is read.
    setTimeout(function () {
      timer = null;
      demoLog(how + " The live region changed " + changes + " times for one reply.");
      if (lost) demoLog("You typed " + lost + (lost === 1 ? " character" : " characters") + " while focus was on the reply. None of it reached the message box.");
      demoLog("Focus is on " + (document.activeElement.classList.contains("bubble") ? "the reply, not the message box" : demoDescribe(document.activeElement)) + ".");
    }, 0);
  }

  function send() {
    var text = box.value.trim();
    if (!text || timer) return;
    box.value = "";
    changes = 0;
    lost = 0;
    bubble(text, true);
    var reply = bubble("", false);
    var shown = 0;
    reply.tabIndex = -1;
    reply.focus();
    demoLog("The reply started and took focus out of the message box.");
    stop.classList.add("on");
    timer = setInterval(function () {
      shown += 1;
      reply.textContent = words.slice(0, shown).join(" ");
      chat.scrollTop = chat.scrollHeight;
      if (shown === words.length) finish("The reply finished.");
    }, ${WORD_MS});
  }

  document.getElementById("send").addEventListener("click", send);
  stop.addEventListener("click", function () { if (timer) finish("Stopped, with a mouse or a finger."); });
  box.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229) { event.preventDefault(); send(); }
  });
  document.addEventListener("keydown", function (event) {
    if (event.key.length === 1 && event.target.classList && event.target.classList.contains("bubble")) lost += 1;
  });
})();
`

function TokenFloodStage() {
  return (
    <BrokenExample
      title="Broken chat example"
      body={BROKEN_BODY}
      css={BROKEN_CSS}
      script={BROKEN_SCRIPT}
      minHeight={520}
    />
  )
}
