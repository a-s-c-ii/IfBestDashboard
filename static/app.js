const API_BASE_URL = '/api';

const videoSelect = document.getElementById('videoSelect');
const totalViews = document.getElementById('totalViews');
const totalLikes = document.getElementById('totalLikes');
const loadingContainer = document.getElementById('loadingContainer');
const skeletonSelect = document.getElementById('skeletonSelect');
const dashboardContent = document.getElementById('dashboardContent');

let myChart = null;

// Функция для генерации динамических дней недели и дат (Последние 7 дней)
function getLast7DaysLabels() {
    const labels = [];
    const locale = 'ru-RU'; // Форматирование дат на русском языке

    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i); // Сдвиг на i дней назад от текущей даты

        // Получаем короткое название дня недели (пн, вт, ср...)
        const weekday = date.toLocaleDateString(locale, { weekday: 'short' });

        // Получаем дату в формате "число.месяц" (например, 26.06)
        const dayMonth = date.toLocaleDateString(locale, {
            day: '2-digit',
            month: '2-digit'
        });

        // Делаем красивую пометку для сегодняшнего дня
        if (i === 0) {
            labels.push(`Сегодня (${dayMonth})`);
        } else {
            // Первая буква дня недели делается заглавной (Пн, Вт...)
            const formattedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
            labels.push(`${formattedWeekday}, ${dayMonth}`);
        }
    }
    return labels;
}

// Управление состоянием загрузки (Skeletons / Spinners)
function showLoading(isLoading) {
    if (isLoading) {
        loadingContainer.classList.remove('hidden');
        skeletonSelect.classList.remove('hidden');
        dashboardContent.classList.add('hidden');
        videoSelect.classList.add('hidden');
    } else {
        loadingContainer.classList.add('hidden');
        skeletonSelect.classList.add('hidden');
        dashboardContent.classList.remove('hidden');
        videoSelect.classList.remove('hidden');
    }
}

// Загрузка списка видео для выпадающего меню (Select)
async function fetchVideos() {
    try {
        const response = await fetch(`${API_BASE_URL}/videos`);
        const videos = await response.json();

        videoSelect.innerHTML = '';
        videos.forEach(video => {
            const option = document.createElement('option');
            option.value = video.id;
            option.textContent = video.title;
            videoSelect.appendChild(option);
        });

        // Автоматически загружаем статистику для первого видео в списке
        if (videos.length > 0) {
            fetchStatistics(videos[0].id);
        }
    } catch (error) {
        console.error('Ошибка загрузки списка видео:', error);
        videoSelect.innerHTML = '<option>Ошибка соединения</option>';
    }
}

// Загрузка метрик и данных графика по конкретному ID видео
async function fetchStatistics(videoId) {
    showLoading(true);
    try {
        const response = await fetch(`${API_BASE_URL}/statistics/${videoId}`);
        if (!response.ok) throw new Error('Video not found');

        const stats = await response.json();

        // Форматируем вывод чисел с разделением тысяч (например, 1 245 вместо 1245)
        totalViews.textContent = stats.views_total.toLocaleString('ru-RU');
        totalLikes.textContent = stats.likes_total.toLocaleString('ru-RU');

        renderChart(stats.views_by_day);
    } catch (error) {
        console.error('Ошибка загрузки статистики:', error);
    } finally {
        showLoading(false);
    }
}

// Отрисовка графиков с помощью библиотеки Chart.js
function renderChart(viewsData) {
    const ctx = document.getElementById('viewsChart').getContext('2d');

    // Если график уже существовал — уничтожаем его перед созданием нового, чтобы данные не накладывались
    if (myChart) {
        myChart.destroy();
    }

    myChart = new Chart(ctx, {
        type: 'bar',
        data: {
            // Динамические подписи дней недели и дат
            labels: getLast7DaysLabels(),
            datasets: [{
                data: viewsData,
                backgroundColor: '#e51c23', // Фирменный красный цвет IfBest
                borderRadius: 6,
                borderSkipped: false,
                barThickness: 32
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: {
                    top: 25 // Отступ сверху, чтобы текстовые цифры над столбиками не обрезались
                }
            },
            plugins: {
                legend: { display: false } // Отключаем легенду, так как у нас один датасет
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#606060', font: { size: 12 } },
                    border: { display: false }
                },
                y: {
                    display: false, // Скрываем вертикальную ось по ТЗ
                    beginAtZero: true,
                    grace: '10%', // Автоматический запас высоты над самым высоким столбиком
                    grid: { display: false },
                    border: { display: false }
                }
            }
        },
        // Кастомный плагин для рисования точных значений просмотров прямо НАД каждым столбиком
        plugins: [{
            id: 'datalabels',
            afterDatasetsDraw(chart) {
                const {ctx, data} = chart;
                ctx.save();
                ctx.font = '11px sans-serif';
                ctx.fillStyle = '#606060';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'bottom';

                chart.getDatasetMeta(0).data.forEach((bar, index) => {
                    const value = data.datasets[0].data[index];
                    ctx.fillText(value, bar.x, bar.y - 6); // Рисуем текст чуть выше (на 6px) верхней границы бара
                });
            }
        }]
    });
}

// Слушатель изменения выбора в выпадающем списке видео
videoSelect.addEventListener('change', (e) => {
    if (e.target.value) {
        fetchStatistics(e.target.value);
    }
});

// Стартовая инициализация приложения при первой загрузке страницы
fetchVideos();