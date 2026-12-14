import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { assistantContent } from "../data/assistantContent.js";
import { contactLinks } from "../data/contactLinks.js";
import { content } from "../data/content.js";
import { projects } from "../data/projects.js";
import { getAssistantThrowVelocity, startAssistantGesture, trackAssistantGesture } from "./assistantGesture.js";
import "./PortfolioAssistant.css";

const assistantAssetPath = `${import.meta.env.BASE_URL}assets/chatbot/`;
const cvLinks = contactLinks.filter((link) => link.key.startsWith("cv"));

const characterImages = {
  idle: `${assistantAssetPath}idle.png`,
  greeting: `${assistantAssetPath}greeting.png`,
  thinking: `${assistantAssetPath}thinking.png`,
  talking: `${assistantAssetPath}talking.png`,
  happy: `${assistantAssetPath}happy.png`,
  bye: `${assistantAssetPath}bye.png`,
  dragging: `${assistantAssetPath}dragging-no-cursor.png`,
  wave: `${assistantAssetPath}greeting.png`,
  thrown: `${assistantAssetPath}dragging-no-cursor.png`,
  sick: `${assistantAssetPath}motion-sick.png`,
  sad: `${assistantAssetPath}sad-after-bump.png`,
};

const DRAG_THRESHOLD = 4;
const SAFE_MARGIN = 12;
// Upper back of the dragging sprite, in fractions of its image square.
const dragAnchor = { x: 0.64, y: 0.52 };
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const clamp = (value, minimum, maximum) =>
  Math.max(minimum, Math.min(value, maximum));

function PortfolioAssistant({ language }) {
  const copy = assistantContent[language];
  const siteContent = content[language];
  const timers = useRef([]);
  const reactionTimer = useRef(null);
  const throwFrame = useRef(null);
  const assistantRef = useRef(null);
  const mascotRef = useRef(null);
  const panelRef = useRef(null);
  const closeButtonRef = useRef(null);
  const messageRef = useRef(null);
  const optionsRef = useRef(null);
  const suppressClick = useRef(false);
  const drag = useRef({
    activePointerId: null,
    x: 0,
    y: 0,
    rotation: 0,
    hasMoved: false,
    lastPointerX: 0,
    startPointerX: 0,
    startPointerY: 0,
    gesture: null,
    isQueasy: false,
  });
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [characterState, setCharacterState] = useState("idle");
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [showTooltip, setShowTooltip] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [reaction, setReaction] = useState(null);

  const getMascotSize = () => mascotRef.current?.offsetWidth ?? 0;

  const clampPosition = (x, y) => {
    const mascotSize = getMascotSize();
    return {
      x: clamp(x, SAFE_MARGIN, Math.max(SAFE_MARGIN, window.innerWidth - mascotSize - SAFE_MARGIN)),
      y: clamp(y, SAFE_MARGIN, Math.max(SAFE_MARGIN, window.innerHeight - mascotSize - SAFE_MARGIN)),
    };
  };

  const updatePanelPosition = (x, y) => {
    const assistant = assistantRef.current;
    const panel = panelRef.current;
    if (!assistant || !panel) {
      return;
    }

    const mascotSize = getMascotSize();
    const panelWidth = panel.offsetWidth;
    const panelHeight = panel.offsetHeight;
    const preferredPanelX = x + mascotSize / 2 > window.innerWidth / 2
      ? x + mascotSize - panelWidth
      : x;
    const panelX = clamp(
      preferredPanelX,
      SAFE_MARGIN,
      Math.max(SAFE_MARGIN, window.innerWidth - panelWidth - SAFE_MARGIN),
    );
    const preferredPanelY = y - panelHeight - 10;
    const panelY = clamp(
      preferredPanelY,
      SAFE_MARGIN,
      Math.max(SAFE_MARGIN, window.innerHeight - panelHeight - SAFE_MARGIN),
    );

    assistant.style.setProperty("--assistant-panel-offset-x", `${panelX - x}px`);
    assistant.style.setProperty("--assistant-panel-offset-y", `${panelY - y}px`);
  };

  const applyVisualState = ({ x, y, rotation }) => {
    const assistant = assistantRef.current;
    if (!assistant) {
      return;
    }

    assistant.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    assistant.style.setProperty("--assistant-drag-rotation", `${rotation.toFixed(2)}deg`);
    updatePanelPosition(x, y);
  };

  const savePosition = () => {
    try {
      const { x, y } = drag.current;
      sessionStorage.setItem("portfolio-assistant-position", JSON.stringify({ x, y }));
    } catch {
      // Position persistence is optional when browser storage is unavailable.
    }
  };

  const showReaction = (name, duration = 0) => {
    window.clearTimeout(reactionTimer.current);
    reactionTimer.current = null;
    setReaction(name);
    if (duration > 0) {
      reactionTimer.current = window.setTimeout(() => {
        reactionTimer.current = null;
        setReaction(null);
      }, duration);
    }
  };

  const stopThrow = () => {
    if (throwFrame.current === null) {
      return;
    }

    window.cancelAnimationFrame(throwFrame.current);
    throwFrame.current = null;
    drag.current.rotation = 0;
    applyVisualState(drag.current);
    savePosition();
  };

  const throwAssistant = (velocity) => {
    const state = drag.current;
    const startX = state.x;
    const targetX = clampPosition(velocity < 0 ? 0 : window.innerWidth, state.y).x;
    const duration = clamp(Math.abs(targetX - startX) / Math.abs(velocity) * 1400, 150, 620);

    const hitWall = () => {
      throwFrame.current = null;
      state.x = targetX;
      state.rotation = 0;
      applyVisualState(state);
      assistantRef.current?.style.setProperty("--assistant-recoil-x", velocity < 0 ? "12px" : "-12px");
      savePosition();
      showReaction("sad", 2200);
    };

    if (prefersReducedMotion()) {
      hitWall();
      return;
    }

    showReaction("thrown");
    state.rotation = Math.sign(velocity) * 15;
    applyVisualState(state);
    const startedAt = performance.now();
    const advanceThrow = (time) => {
      const progress = clamp((time - startedAt) / duration, 0, 1);
      if (progress >= 1) {
        hitWall();
        return;
      }

      const eased = 1 - (1 - progress) ** 2;
      state.x = startX + (targetX - startX) * eased;
      applyVisualState(state);
      throwFrame.current = window.requestAnimationFrame(advanceThrow);
    };
    throwFrame.current = window.requestAnimationFrame(advanceThrow);
  };

  const schedule = (callback, delay) => {
    const timer = window.setTimeout(() => {
      timers.current = timers.current.filter((currentTimer) => currentTimer !== timer);
      callback();
    }, delay);
    timers.current.push(timer);
  };

  const clearTimers = () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  };

  useEffect(() => {
    for (const pose of ["dragging", "sick", "sad"]) {
      const image = new Image();
      image.src = characterImages[pose];
    }
    showReaction("wave", 1550);

    let savedPosition;
    try {
      savedPosition = JSON.parse(sessionStorage.getItem("portfolio-assistant-position"));
    } catch {
      savedPosition = null;
    }

    const mascotSize = getMascotSize();
    const initialPosition = clampPosition(
      Number.isFinite(savedPosition?.x)
        ? savedPosition.x
        : window.innerWidth - mascotSize - 24,
      Number.isFinite(savedPosition?.y)
        ? savedPosition.y
        : window.innerHeight - mascotSize - 20,
    );
    drag.current.x = initialPosition.x;
    drag.current.y = initialPosition.y;
    applyVisualState(drag.current);

    const handleViewportChange = () => {
      if (throwFrame.current !== null) {
        stopThrow();
        showReaction(null);
      }
      const position = clampPosition(drag.current.x, drag.current.y);
      drag.current.x = position.x;
      drag.current.y = position.y;
      applyVisualState(drag.current);
    };

    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("orientationchange", handleViewportChange);

    return () => {
      clearTimers();
      window.clearTimeout(reactionTimer.current);
      if (throwFrame.current !== null) {
        window.cancelAnimationFrame(throwFrame.current);
        throwFrame.current = null;
      }
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("orientationchange", handleViewportChange);
    };
  }, []);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("portfolio-assistant-tooltip")) {
        return undefined;
      }

      const timer = window.setTimeout(() => {
        setShowTooltip(true);
        sessionStorage.setItem("portfolio-assistant-tooltip", "shown");
      }, 3200);
      const hideTimer = window.setTimeout(() => setShowTooltip(false), 6800);

      return () => {
        window.clearTimeout(timer);
        window.clearTimeout(hideTimer);
      };
    } catch {
      return undefined;
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && isOpen) {
        closeAssistant();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isClosing]);

  useLayoutEffect(() => {
    applyVisualState(drag.current);
  }, [isOpen, language, selectedQuestion, characterState]);

  useLayoutEffect(() => {
    if (selectedQuestion) {
      messageRef.current?.focus({ preventScroll: true });
    }
  }, [selectedQuestion]);

  useEffect(() => {
    if (!isOpen || !panelRef.current) {
      return undefined;
    }

    closeButtonRef.current?.focus({ preventScroll: true });
    const observer = new ResizeObserver(() => {
      updatePanelPosition(drag.current.x, drag.current.y);
    });
    observer.observe(panelRef.current);
    return () => observer.disconnect();
  }, [isOpen]);

  const openAssistant = () => {
    stopThrow();
    showReaction(null);
    clearTimers();
    setShowTooltip(false);
    setIsClosing(false);
    setIsOpen(true);
    setSelectedQuestion(null);
    setCharacterState("greeting");
  };

  const closeAssistant = () => {
    if (isClosing) {
      return;
    }

    stopThrow();
    showReaction(null);
    clearTimers();
    mascotRef.current?.focus({ preventScroll: true });
    setIsClosing(true);
    setCharacterState("bye");
    schedule(() => {
      setIsOpen(false);
      setIsClosing(false);
      setSelectedQuestion(null);
      setCharacterState("idle");
    }, 360);
  };

  const selectQuestion = (questionId) => {
    if (isClosing) {
      return;
    }

    clearTimers();
    setSelectedQuestion(questionId);
    setCharacterState("thinking");
    schedule(() => setCharacterState("talking"), 650);
  };

  const returnToQuestions = () => {
    if (isClosing) {
      return;
    }

    clearTimers();
    setSelectedQuestion(null);
    setCharacterState("greeting");
    schedule(() => optionsRef.current?.querySelector("button")?.focus({ preventScroll: true }), 0);
  };

  const handleSectionAction = (sectionId) => {
    setCharacterState("happy");
    document.querySelector(sectionId)?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
    schedule(() => setCharacterState("talking"), 650);
  };

  const handleLinkAction = () => {
    setCharacterState("happy");
    schedule(() => setCharacterState("talking"), 650);
  };

  const handleProjectLink = (event) => {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      closeAssistant();
    }
  };

  const handlePointerDown = (event) => {
    const state = drag.current;
    if (event.button !== 0 || !event.isPrimary || state.activePointerId !== null) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    stopThrow();
    showReaction(null);
    suppressClick.current = false;
    state.activePointerId = event.pointerId;
    state.hasMoved = false;
    state.startPointerX = event.clientX;
    state.startPointerY = event.clientY;
    state.lastPointerX = event.clientX;
    state.gesture = startAssistantGesture(event.clientX, event.timeStamp);
    state.isQueasy = false;
  };

  useEffect(() => {
    const handlePointerMove = (event) => {
      const state = drag.current;
      if (state.activePointerId !== event.pointerId) {
        return;
      }

      const offsetX = event.clientX - state.startPointerX;
      const offsetY = event.clientY - state.startPointerY;
      if (!state.hasMoved && Math.hypot(offsetX, offsetY) <= DRAG_THRESHOLD) {
        return;
      }

      if (!state.hasMoved) {
        state.hasMoved = true;
        setIsDragging(true);
      }

      if (!state.isQueasy && trackAssistantGesture(state.gesture, event.clientX, event.timeStamp)) {
        state.isQueasy = true;
        showReaction("queasy");
      }
      event.preventDefault();
      const mascotSize = getMascotSize();
      const position = clampPosition(
        event.clientX - mascotSize * dragAnchor.x,
        event.clientY - mascotSize * dragAnchor.y,
      );
      const horizontalVelocity = event.clientX - state.lastPointerX;
      state.x = position.x;
      state.y = position.y;
      state.lastPointerX = event.clientX;
      state.rotation = clamp(horizontalVelocity * 0.85, -12, 12);
      applyVisualState(state);
    };

    const finishPointerInteraction = (event) => {
      const state = drag.current;
      if (state.activePointerId !== event.pointerId) {
        return;
      }

      state.activePointerId = null;
      setIsDragging(false);
      if (state.hasMoved) {
        suppressClick.current = true;
        state.rotation = 0;
        applyVisualState(state);
        if (event.type === "pointerup") {
          if (state.isQueasy) {
            showReaction("sick", 1600);
          } else {
            const velocity = getAssistantThrowVelocity(state.gesture, event.timeStamp);
            if (velocity) {
              throwAssistant(velocity);
              return;
            }
          }
        } else if (state.isQueasy) {
          showReaction(null);
        }
        savePosition();
      }
    };

    const mascot = mascotRef.current;
    mascot?.addEventListener("lostpointercapture", finishPointerInteraction);
    window.addEventListener("pointermove", handlePointerMove, { passive: false });
    window.addEventListener("pointerup", finishPointerInteraction);
    window.addEventListener("pointercancel", finishPointerInteraction);

    return () => {
      mascot?.removeEventListener("lostpointercapture", finishPointerInteraction);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", finishPointerInteraction);
      window.removeEventListener("pointercancel", finishPointerInteraction);
    };
  }, []);

  const handleMascotClick = (event) => {
    if (event.detail > 0 && suppressClick.current) {
      suppressClick.current = false;
      return;
    }

    if (isOpen) {
      closeAssistant();
    } else {
      openAssistant();
    }
  };

  const isThinking = selectedQuestion && characterState === "thinking";
  const responseIsReady = selectedQuestion && !isThinking;
  const displayedCharacterState = isDragging ? "dragging" : (reaction ?? characterState);
  const orderedProjects = [...projects[language]].sort(
    (firstProject, secondProject) =>
      (firstProject.priority ?? 99) - (secondProject.priority ?? 99),
  );

  const renderResponse = () => {
    if (!responseIsReady) {
      return null;
    }

    if (selectedQuestion === "about") {
      return (
        <>
          <p>{siteContent.about.paragraphs[0]}</p>
          <button className="assistant-action" type="button" onClick={() => handleSectionAction("#about")}>
            {copy.actions.about}
          </button>
        </>
      );
    }

    if (selectedQuestion === "projects") {
      return (
        <>
          <p>{copy.answers.projects}</p>
          <div className="assistant-project-list">
            {orderedProjects.slice(0, 3).map((project) => (
              <a key={project.id} href={`#${project.id}`} onClick={handleProjectLink}>
                {project.title}
              </a>
            ))}
          </div>
          <button className="assistant-action" type="button" onClick={() => handleSectionAction("#projects")}>
            {copy.actions.projects}
          </button>
        </>
      );
    }

    if (selectedQuestion === "technology") {
      return (
        <>
          <p>{copy.answers.technology}</p>
          <ul className="assistant-area-list">
            {siteContent.skills.items.map((technology) => (
              <li key={technology}>{technology}</li>
            ))}
          </ul>
          <button className="assistant-action" type="button" onClick={() => handleSectionAction("#skills")}>
            {copy.actions.skills}
          </button>
        </>
      );
    }

    if (selectedQuestion === "cv") {
      return (
        <>
          <p>{copy.answers.cv}</p>
          <div className="assistant-contact-actions">
            {cvLinks.map((link) => (
              <a
                key={link.key}
                className="assistant-action"
                href={link.href}
                target="_blank"
                rel="noreferrer"
                onClick={handleLinkAction}
              >
                {copy.actions[link.key]}
              </a>
            ))}
          </div>
        </>
      );
    }

    if (selectedQuestion === "contact") {
      return (
        <>
          <p>{copy.answers.contact}</p>
          <div className="assistant-contact-actions">
            {contactLinks.slice(0, 2).map((link) => (
              <a key={link.key} className="assistant-action" href={link.href} target={link.href.startsWith("http") ? "_blank" : undefined} rel={link.href.startsWith("http") ? "noreferrer" : undefined} onClick={handleLinkAction}>
                {copy.actions[link.key]}
              </a>
            ))}
            <button className="assistant-action" type="button" onClick={() => handleSectionAction("#contact")}>
              {copy.actions.contact}
            </button>
          </div>
        </>
      );
    }

    return <p>{copy.answers.builds}</p>;
  };

  return (
    <aside
      ref={assistantRef}
      className={`portfolio-assistant${isDragging ? " assistant-dragging" : ""}`}
      data-queasy={reaction === "queasy" || undefined}
      aria-label={copy.heading}
    >
      {showTooltip && !isOpen && <span className="assistant-tooltip">{copy.tooltip}</span>}
      {isOpen && (
        <section
          ref={panelRef}
          id="portfolio-assistant-panel"
          className={`assistant-panel${isClosing ? " assistant-panel-closing" : ""}`}
          role="dialog"
          aria-labelledby="portfolio-assistant-heading"
        >
          <header className="assistant-header">
            <span id="portfolio-assistant-heading">{copy.heading}</span>
            <button ref={closeButtonRef} type="button" onClick={closeAssistant} aria-label={copy.closeLabel}>
              <span aria-hidden="true">×</span>
            </button>
          </header>
          <div ref={messageRef} className="assistant-message" tabIndex={-1} aria-live="polite" aria-atomic="true">
            {!selectedQuestion && <p>{copy.greeting}</p>}
            {isThinking && (
              <p className="assistant-thinking">
                <span>{copy.thinkingLabel}</span>
                <i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" />
              </p>
            )}
            {renderResponse()}
          </div>
          {!selectedQuestion ? (
            <div ref={optionsRef} className="assistant-options">
              {copy.questions.map((question) => (
                <button key={question.id} className="assistant-option" type="button" onClick={() => selectQuestion(question.id)}>
                  {question.label}
                </button>
              ))}
            </div>
          ) : responseIsReady ? (
            <div className="assistant-follow-up">
              <span>{copy.prompt}</span>
              <button type="button" onClick={returnToQuestions}>{copy.backToQuestions}</button>
            </div>
          ) : null}
        </section>
      )}
      <button
        ref={mascotRef}
        className={`assistant-mascot assistant-mascot-${displayedCharacterState}`}
        style={{ "--assistant-drag-anchor": `${dragAnchor.x * 100}% ${dragAnchor.y * 100}%` }}
        type="button"
        onClick={handleMascotClick}
        onPointerDown={handlePointerDown}
        aria-label={isOpen ? copy.closeLabel : copy.ariaLabel}
        aria-expanded={isOpen}
        aria-controls={isOpen ? "portfolio-assistant-panel" : undefined}
      >
        <span className="assistant-mascot-body">
          <img src={characterImages[displayedCharacterState] ?? characterImages.idle} alt="" aria-hidden="true" draggable={false} />
        </span>
      </button>
    </aside>
  );
}

export default PortfolioAssistant;
