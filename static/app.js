const API_BASE_URL = '/api';

const videoSelect = document.getElementById('videoSelect');
const totalViews = document.getElementById('totalViews');
const totalLikes = document.getElementById('totalLikes');
const loadingContainer = document.getElementById('loadingContainer');
const skeletonSelect = document.getElementById('skeletonSelect');
const dashboardContent = document.getElementById('dashboardContent');



let myChart = null;

function getLast7DaysLabels() {
    const labels = [];
    const locale = 'ru-RU';

    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);

        const weekday = date.toLocaleDateString(locale, { weekday: 'short' });

        const dayMonth = date.toLocaleDateString(locale, {
            day: '2-digit',
            month: '2-digit'
        });

        if (i === 0) {
            labels.push(`Сегодня (${dayMonth})`);
        } else {
            const formattedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
            labels.push(`${formattedWeekday}, ${dayMonth}`);
        }
    }
    return labels;
}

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

        if (videos.length > 0) {
            fetchStatistics(videos[0].id);
        }
    } catch (error) {
        console.error('Ошибка загрузки списка видео:', error);
        videoSelect.innerHTML = '<option>Ошибка соединения</option>';
    }
}

async function fetchStatistics(videoId) {
    showLoading(true);
    try {
        const response = await fetch(`${API_BASE_URL}/statistics/${videoId}`);
        if (!response.ok) throw new Error('Video not found');

        const stats = await response.json();

        totalViews.textContent = stats.views_total.toLocaleString('ru-RU');
        totalLikes.textContent = stats.likes_total.toLocaleString('ru-RU');

        renderChart(stats.views_by_day);
    } catch (error) {
        console.error('Ошибка загрузки статистики:', error);
    } finally {
        showLoading(false);
    }
}

function renderChart(viewsData) {
    const ctx = document.getElementById('viewsChart').getContext('2d');

    if (myChart) {
        myChart.destroy();
    }

    myChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: getLast7DaysLabels(),
            datasets: [{
                data: viewsData,
                backgroundColor: '#e51c23',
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
                    top: 25
                }
            },
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#606060', font: { size: 12 } },
                    border: { display: false }
                },
                y: {
                    display: false,
                    beginAtZero: true,
                    grace: '10%',
                    grid: { display: false },
                    border: { display: false }
                }
            }
        },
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
                    ctx.fillText(value, bar.x, bar.y - 6);
                });
            }
        }]
    });
}

videoSelect.addEventListener('change', (e) => {
    if (e.target.value) {
        fetchStatistics(e.target.value);
    }
});

fetchVideos();