# Shared browser C++ runner

`dist/course-controls.mjs` owns one compiler worker per reading window. Hash navigation keeps the worker's compiled Wasm modules and sysroot bytes warm. Each run creates an isolated memfs, so lesson files and a previous run's database do not leak into another program. The capstone receives only its explicit saved `people.cpf` bytes. Tabs do not share an executing worker.

The header shows compact runtime availability; detailed Stopped, Starting, Compiling, Linking, Running, Ready or failed-startup text remains in the Code runner dialog. Start runner prepares the toolchain without executing learner code. Free memory terminates the worker. Run starts it automatically if necessary. The default idle timeout is 30 minutes; learners may select 5, 15, 30 or 60 minutes. The preference is saved. Idle time uses wall-clock elapsed time and is checked on return from a suspended tab. Never stop a currently executing run merely because an idle deadline elapsed.

The first implicit start explains local CPU/memory use before work begins. An explicit start from the header acknowledges that explanation so Run does not repeat it. The notice is a persistent native modal, with a dimmed background and keyboard dismissal; it does not arrive after execution or disappear on a timer. Settings remain accessible in the header.

Loading/building has a two-minute deadline; program execution has a separate five-second deadline. Stop interrupts the worker, keeps source, stdin, previous output and the saved database, then permits a clean run. Ordinary compiler failures keep the warm compiled modules. Runtime download failures discard poisoned asset promises and use the shared recovery dialog. See [offline/update recovery](offline-update-design.md).

A ready worker reserves memory but is not continuously compiling. Do not display whole-tab JavaScript heap as Wasm memory, or fabricated per-worker CPU percentages. The browser API cannot reliably report a portable total. Explain this in optional settings rather than adding noisy numbers to the lesson.


## Compact shared header status

Keep Code runner and Offline on a single line with the existing action and at least 48px hit area. Overlay a 15px round badge at the lower right of the 24px Material icon, using a 2px surface border and an 11px shape: green tick for ready, blue activity for genuine loading/execution/verification, grey dot for not initialised, red exclamation for an unavailable runtime/corrupt saved copy, and amber pause only for a requested, actually paused transfer. A terminal byte/hash or storage failure is red when there is no verified current copy; ordinary cancellation stays neutral, while an already verified copy survives a failed update. Keep update metadata independent of offline availability. Respect reduced motion, forced colours, accessible names and polite state changes. Never make a learner compilation diagnostic, nonzero exit or normal completion appear to be an infrastructure failure. Cancelling C++ releases the worker, so it returns to neutral until a real preparation succeeds. Runtime/error/recovery details belong beside the program or in the existing settings and recovery dialog, never as a persistent second header row.

## Anchored runner settings

The Code runner action opens a compact, dismissible nonmodal panel anchored to the header and fitted within the viewport, using the [CUDA Python Lab runner pattern](https://github.com/snowch/cuda-python-lab/blob/main/docs/code-runner-design.md). Close and Escape restore visible keyboard focus; clicking elsewhere or navigating closes settings without starting or stopping the runtime. A replaced focused lifecycle action hands focus to the next available action (or Close), and the panel remains reachable if its header anchor scrolls outside the viewport. The first-use notice and runtime recovery remain native modals. The panel prioritises runtime status, scoped measurements, the saved keep-ready timeout, the applicable lifecycle action, and the saved-work explanation.

The memory row shows zero for a released worker and Unavailable when live: it does not estimate transient compiler and program allocations. The last compile and run is the elapsed successful run, including startup; preparations, errors and interruptions do not replace it.
