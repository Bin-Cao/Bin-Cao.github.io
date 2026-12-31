// aHR0cHM6Ly9naXRodWIuY29tL2x1b3N0MjYvYWNhZGVtaWMtaG9tZXBhZ2U=
// Cover links still open the source image if the browser lacks native dialogs.
(function () {
    const dialog = document.querySelector('.image-lightbox');
    if (!dialog || !dialog.showModal) return;

    const image = dialog.querySelector('img');
    const caption = dialog.querySelector('figcaption');
    const original = dialog.querySelector('a');

    function showImage(src, title) {
        image.src = src;
        image.alt = title;
        caption.textContent = title;
        original.href = src;
        dialog.showModal();
        document.documentElement.classList.add('preview-open');
    }

    document.querySelectorAll('[data-cover-preview]').forEach(function (cover) {
        cover.setAttribute('aria-haspopup', 'dialog');
        cover.addEventListener('click', function (event) {
            if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
            event.preventDefault();
            const title = cover.closest('[data-publication-entry]').querySelector('.publication-title');
            showImage(cover.href, title.textContent.trim());
        });
    });

    document.querySelectorAll('img.profile-portrait').forEach(function (portrait) {
        portrait.addEventListener('dblclick', function () {
            showImage(portrait.dataset.src || portrait.src, portrait.alt || 'Portrait');
        });
    });

    dialog.querySelector('[data-preview-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', function (event) {
        if (event.target === dialog || event.target === image) dialog.close();
    });
    dialog.addEventListener('close', function () {
        document.documentElement.classList.remove('preview-open');
        image.removeAttribute('src');
        original.removeAttribute('href');
    });
})();

$(function () {
    lazyLoadOptions = {
        scrollDirection: 'vertical',
        effect: 'fadeIn',
        effectTime: 300,
        placeholder: "",
        onError: function(element) {
            console.log('[lazyload] Error loading ' + element.data('src'));
        },
        afterLoad: function(element) {
            if (element.is('img')) {
                // remove background-image style
                element.css('background-image', 'none');
                element.css('min-height', '0');
            } else if (element.is('div')) {
                // set the style to background-size: cover; 
                element.css('background-size', 'cover');
                element.css('background-position', 'center');
            }
        }
    }

    $('img.lazy, div.lazy:not(.always-load)').Lazy({visibleOnly: true, ...lazyLoadOptions});
    $('div.lazy.always-load').Lazy({visibleOnly: false, ...lazyLoadOptions});

    $('[data-toggle="tooltip"]').tooltip()

    var $grid = $('.grid').masonry({
        "percentPosition": true,
        "itemSelector": ".grid-item",
        "columnWidth": ".grid-sizer"
    });
    // layout Masonry after each image loads
    $grid.imagesLoaded().progress(function () {
        $grid.masonry('layout');
    });

    $(".lazy").on("load", function () {
        $grid.masonry('layout');
    });

    var revealPublications = function () {
        var $entries = $('[data-publication-entry]');
        if (!$entries.length || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        $entries.each(function (index) {
            $(this).addClass('publication-reveal').css('transition-delay', Math.min(index % 6, 5) * 55 + 'ms');
        });

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    $(entry.target).addClass('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });

        $entries.each(function () {
            observer.observe(this);
        });
    };

    revealPublications();

    $('[data-publication-toggle]').each(function () {
        var $toggle = $(this);
        var $abstract = $toggle.prev('.publication-abstract');

        if (!$abstract.length || $abstract[0].scrollHeight <= $abstract[0].clientHeight + 1) {
            $toggle.addClass('is-hidden');
        }

        $toggle.on('click', function () {
            var expanded = $abstract.toggleClass('is-expanded').hasClass('is-expanded');
            var getI18nText = window.siteI18nText || function (key) {
                return key === 'publication.show_less' ? 'Show less' : 'Show more';
            };
            $toggle.text(getI18nText(expanded ? 'publication.show_less' : 'publication.show_more'));
        });
    });

    $('.publication-filter-scope').each(function () {
        var $scope = $(this);
        var $input = $scope.find('[data-publication-search-input]').first();
        var $entries = $scope.find('[data-publication-entry]');
        var $noResults = $scope.find('[data-publication-no-results]').first();

        if (!$input.length || !$entries.length) {
            return;
        }

        var normalize = function (value) {
            return (value || '').toString().toLowerCase().replace(/\s+/g, ' ').trim();
        };

        var filterPublications = function () {
            var query = normalize($input.val());
            var visibleCount = 0;

            $entries.each(function () {
                var $entry = $(this);
                var searchText = normalize($entry.attr('data-publication-search') + ' ' + $entry.text());
                var isVisible = !query || searchText.indexOf(query) !== -1;

                this.hidden = !isVisible;
                if (isVisible) {
                    visibleCount += 1;
                }
            });

            $scope.find('[data-publication-year-group]').each(function () {
                var $group = $(this);
                var hasVisiblePapers = $group.find('[data-publication-entry]:not([hidden])').length > 0;
                $group.toggle(hasVisiblePapers);
            });

            $noResults.toggle(visibleCount === 0);
        };

        $noResults.hide();
        $input.on('input', filterPublications);
        filterPublications();
    });
});
