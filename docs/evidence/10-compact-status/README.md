# Compact runtime status, issue #10

Application candidate a360cd7d56d28d1ba448fd1195ce8bec7daa4aed was built with identical application source before commit (build metadata identifies preceding version). Final source e8394aa1633d230f1addbea312856b909285674f adds a cancellation guard and real update-cancellation regression; native Chromium 200% evidence is from initial 30f0e39 candidate with identical header styling.

- Pinned actual C++ toolchain artifacts downloaded and checked; versioned build passed.
- Real compiler startup, valid output, ordinary compile error and nonzero exit retain green, actual busy running/cancel, genuine runtime HTTP503 and recovered startup.
- Offline: real HTTP200 wrong-byte release file rejected by digest; red status then true file retry green; verified offline and actual fresh-tab compile, corrupt-cache repair. Genuine HTTP503 update pause captured on earlier candidate. Full real A→B update journey passed. 
- Header matrices at 320/360/390/768/1440 light/dark, no scroll overflow, 48px targets, keyboard focus return and touch, reduced motion. Raw geometry in transitions.json.
- Actual browser-native Chromium Settings 200%, DPR 2 light/dark and full screenshots.
- No physical-device, independent review, exact green hosted-CI or live publication claim.

Final source e8394aa actual A→B update with cancellation-retains-ready regression PASS, see cpp-foundry-update-corrected.log.
