/**
 * 피드 런타임 — 프리렌더된 HTML 위에 이미지 넘기기(Swiper)와 크게 보기(모달)만 얹는다.
 *
 * 유머는 scripts/prerender.mjs 가 빌드할 때 데브이벤트 API 에서 받아 HTML 에 넣는다.
 * 브라우저는 API 를 부르지 않는다. 더 보려는 사람은 데브이벤트(https://devevent.app/humor)로 간다.
 */
(function () {
    // 이미지가 두 장 이상인 유머에만 붙인다 (한 장이면 prerender 가 넘기기 단추를 그리지 않는다)
    function initSwipers(root) {
        if (typeof Swiper === 'undefined') return;
        root.querySelectorAll('.feed-item .swiper:not(.swiper-initialized)').forEach(el => {
            if (el.querySelectorAll('.swiper-slide').length < 2) return;
            new Swiper(el, {
                pagination: { el: el.querySelector('.swiper-pagination') },
                navigation: {
                    nextEl: el.querySelector('.swiper-button-next'),
                    prevEl: el.querySelector('.swiper-button-prev'),
                },
            });
        });
    }

    // ── 모달 (inline onclick 에서 부르므로 전역) ──
    const modal = document.getElementById('imageModal');
    const modalImg = document.getElementById('modalImage');
    window.openModal = function (src) {
        if (!modal || !modalImg) return;
        modalImg.src = src;
        modal.style.display = 'block';
    };
    const closeModal = () => { if (modal) modal.style.display = 'none'; };

    document.addEventListener('DOMContentLoaded', () => {
        initSwipers(document);

        if (modal) {
            const closeBtn = modal.querySelector('.modal-close');
            if (closeBtn) closeBtn.onclick = closeModal;
            modal.onclick = e => { if (e.target === modal) closeModal(); };
            document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
        }
    });
})();
