import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

const API = "http://localhost:8080/api";
const LEETCODE_BASE = "https://leetcode.ca"; // your urls are relative like "/2020-.../"

function useLocalStorageState(key, initialValue) {
    const [v, setV] = useState(() => {
        try {
            const raw = localStorage.getItem(key);
            return raw == null ? initialValue : JSON.parse(raw);
        } catch {
            return initialValue;
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem(key, JSON.stringify(v));
        } catch {}
    }, [key, v]);

    return [v, setV];
}

function useDebouncedValue(value, delayMs) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delayMs);
        return () => clearTimeout(t);
    }, [value, delayMs]);
    return debounced;
}

function clamp01(x) {
    if (x < 0) return 0;
    if (x > 1) return 1;
    return x;
}

function ProgressRing({ value01, size = 46, stroke = 6 }) {
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const dash = c * (1 - clamp01(value01));
    return (
        <svg width={size} height={size} style={{ display: "block" }}>
            <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke="rgba(255,255,255,0.10)"
                strokeWidth={stroke}
            />
            <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke="currentColor"
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={dash}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
        </svg>
    );
}

function normalizeUrl(u) {
    if (!u) return "";
    // already absolute
    if (u.startsWith("http://") || u.startsWith("https://")) return u;
    // relative from leetcode.ca
    if (u.startsWith("/")) return LEETCODE_BASE + u;
    return LEETCODE_BASE + "/" + u;
}

export default function App() {
    const [problems, setProblems] = useState([]);
    const [loading, setLoading] = useState(true);

    // UI preferences persisted
    const [search, setSearch] = useLocalStorageState("ui.search", "");
    const [filter, setFilter] = useLocalStorageState("ui.filter", "all"); // all | todo | done
    const [sort, setSort] = useLocalStorageState("ui.sort", "default"); // default | title | id
    const [hideDone, setHideDone] = useLocalStorageState("ui.hideDone", false);

    const debouncedSearch = useDebouncedValue(search, 150);
    const searchRef = useRef(null);

    async function fetchProblems() {
        setLoading(true);
        try {
            const res = await fetch(`${API}/problems`);
            const data = await res.json();
            setProblems(data);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchProblems();
    }, []);

    // Keyboard shortcuts
    useEffect(() => {
        function onKeyDown(e) {
            // "/" focus search (like GitHub)
            if (e.key === "/" && document.activeElement?.tagName !== "INPUT") {
                e.preventDefault();
                searchRef.current?.focus();
            }
            // Esc clears search
            if (e.key === "Escape") {
                setSearch("");
                searchRef.current?.blur();
            }
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [setSearch]);

    // Optimistic toggle: instant UI + move to end.
    // Then call backend, then soft refresh (optional) to keep order consistent.
    async function toggle(id) {
        setProblems((prev) => {
            const idx = prev.findIndex((x) => x.id === id);
            if (idx === -1) return prev;

            const copy = [...prev];
            const item = { ...copy[idx], completed: !copy[idx].completed };
            copy.splice(idx, 1);

            // Always push toggled item to end (your backend also does this)
            copy.push(item);
            return copy;
        });

        try {
            await fetch(`${API}/problems/${id}/toggle`, { method: "POST" });
        } catch {
            // if failed, re-sync from server
        } finally {
            // keep it snappy; refresh silently
            fetchProblems();
        }
    }

    const stats = useMemo(() => {
        const total = problems.length;
        const done = problems.reduce((a, p) => a + (p.completed ? 1 : 0), 0);
        const todo = total - done;
        return { total, done, todo, pct: total ? Math.round((done / total) * 100) : 0 };
    }, [problems]);

    const visible = useMemo(() => {
        let list = problems;

        // filter by completed
        if (filter === "todo") list = list.filter((p) => !p.completed);
        if (filter === "done") list = list.filter((p) => p.completed);

        // hide done completely (strong toggle)
        if (hideDone) list = list.filter((p) => !p.completed);

        // search
        const q = debouncedSearch.trim().toLowerCase();
        if (q) list = list.filter((p) => p.title.toLowerCase().includes(q));

        // sort
        if (sort === "title") list = [...list].sort((a, b) => a.title.localeCompare(b.title));
        else if (sort === "id") list = [...list].sort((a, b) => a.id - b.id);

        return list;
    }, [problems, filter, hideDone, debouncedSearch, sort]);

    const doneList = useMemo(() => problems.filter((p) => p.completed), [problems]);
    const todoList = useMemo(() => problems.filter((p) => !p.completed), [problems]);

    return (
        <div className="page">
            <div className="topbar">
                <div className="top-left">
                    <div className="title">
                        Amazon Problems <span className="badge">TODO</span>
                    </div>
                    <div className="subtitle">
                        <span className="muted">Shortcuts:</span> <kbd>/</kbd> search, <kbd>Esc</kbd> clear
                    </div>
                </div>

                <div className="top-right">
                    <div className="ringWrap" title={`${stats.done}/${stats.total} (${stats.pct}%)`}>
                        <div className="ring">
                            <ProgressRing value01={stats.total ? stats.done / stats.total : 0} />
                        </div>
                        <div className="ringText">
                            <div className="ringPct">{stats.pct}%</div>
                            <div className="ringSmall">done</div>
                        </div>
                    </div>

                    <div className="stats">
                        <div className="stat">
                            <div className="statNum">{stats.todo}</div>
                            <div className="statLbl">Todo</div>
                        </div>
                        <div className="stat">
                            <div className="statNum">{stats.done}</div>
                            <div className="statLbl">Done</div>
                        </div>
                        <div className="stat">
                            <div className="statNum">{stats.total}</div>
                            <div className="statLbl">Total</div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="controls">
                <input
                    ref={searchRef}
                    className="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search problems… (ex: LCA, Salary, Tree)"
                />

                <div className="seg">
                    <button className={filter === "all" ? "segBtn active" : "segBtn"} onClick={() => setFilter("all")}>
                        All
                    </button>
                    <button className={filter === "todo" ? "segBtn active" : "segBtn"} onClick={() => setFilter("todo")}>
                        Todo
                    </button>
                    <button className={filter === "done" ? "segBtn active" : "segBtn"} onClick={() => setFilter("done")}>
                        Done
                    </button>
                </div>

                <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
                    <option value="default">Sort: Default</option>
                    <option value="title">Sort: Title</option>
                    <option value="id">Sort: ID</option>
                </select>

                <label className="check">
                    <input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} />
                    Hide completed
                </label>

                <button className="btn" onClick={fetchProblems}>
                    {loading ? "Refreshing…" : "Refresh"}
                </button>
            </div>

            <div className="content">
                <div className="panel">
                    <div className="panelHead">
                        <div className="panelTitle">
                            Showing <span className="pill">{visible.length}</span>
                            {debouncedSearch.trim() ? (
                                <span className="muted"> for “{debouncedSearch.trim()}”</span>
                            ) : null}
                        </div>
                        <div className="panelHint muted">
                            Tip: click “Open” to go to the problem page.
                        </div>
                    </div>

                    <div className="list">
                        {visible.map((p) => {
                            const href = normalizeUrl(p.url);
                            return (
                                <div key={p.id} className={p.completed ? "row done" : "row"}>
                                    <label className="rowLeft">
                                        <input
                                            type="checkbox"
                                            checked={p.completed}
                                            onChange={() => toggle(p.id)}
                                        />
                                        <span className="rowTitle">{p.title}</span>
                                    </label>

                                    <div className="rowRight">
                                        {href ? (
                                            <a className="link" href={href} target="_blank" rel="noreferrer">
                                                Open ↗
                                            </a>
                                        ) : (
                                            <span className="muted">No link</span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}

                        {!loading && visible.length === 0 && (
                            <div className="empty">
                                <div className="emptyTitle">No matches</div>
                                <div className="muted">Try clearing search or changing filter.</div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Optional: quick overview blocks */}
                <div className="side">
                    <div className="mini">
                        <div className="miniTitle">Quick Peek</div>
                        <div className="miniRow">
                            <span className="muted">Top Todo</span>
                            <span className="pill">{todoList[0]?.title ? "1st" : "-"}</span>
                        </div>
                        <div className="miniText">
                            {todoList[0]?.title || "All done 🎉"}
                        </div>
                    </div>

                    <div className="mini">
                        <div className="miniTitle">Completed</div>
                        <div className="miniRow">
                            <span className="muted">Count</span>
                            <span className="pill">{doneList.length}</span>
                        </div>
                        <div className="miniText muted">
                            Completed items automatically drift to the bottom.
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
