// Global Variables
const navItems = document.querySelectorAll('.nav-item');
const sections = document.querySelectorAll('.view');
const globalCountry = document.getElementById("global-country");
const citySelect = document.getElementById("global-city");
const selectedDestination = document.getElementById("selected-destination");
const globalSearchBtn = document.getElementById("global-search-btn");
const globalYear = document.getElementById("global-year");
const burgerBtn = document.getElementById("mobile-menu-btn");
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebar-overlay");

// Currency Converter Elements
const amountInput = document.getElementById("currency-amount");
const fromSelect = document.getElementById("currency-from");
const toSelect = document.getElementById("currency-to");
const convertBtn = document.getElementById("convert-btn");
const swapBtn = document.getElementById("swap-currencies-btn");
const resultFromAmount = document.querySelector(".conversion-from .amount");
const resultFromCode = document.querySelector(".conversion-from .currency-code");
const resultToAmount = document.querySelector(".conversion-to .amount");
const resultToCode = document.querySelector(".conversion-to .currency-code");
const rateInfo = document.querySelector(".exchange-rate-info p");
const lastUpdated = document.querySelector(".exchange-rate-info small");
const popularCards = document.querySelectorAll(".popular-currency-card");



/*********************************** sidebar **************************************/

let bigData = []; 
let currentCountryData = null;
burgerBtn.addEventListener("click", () => {
    if (window.innerWidth <= 1024) {
        sidebar.classList.toggle("sidebar-visible");
        overlay.classList.toggle("hidden");
    }
});

overlay.addEventListener("click", () => {
    sidebar.classList.remove("sidebar-visible");
    overlay.classList.add("hidden");
});

navItems.forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        const targetView = item.getAttribute('data-view');
        
        navItems.forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');

        sections.forEach(section => {
            section.classList.remove('active');
            if (section.id === `${targetView}-view`) {
                section.classList.add('active');
            }
        });
        
        const pageTitle = document.getElementById('page-title');
        const Ptext = item.querySelector('span').textContent;
        if (pageTitle) pageTitle.textContent = Ptext;
        
        if (targetView === 'my-plans') {
            renderMyPlans('all');
        }
    });
});

/*********************************** clock **************************************/

function startLiveClock() {
    const dateTimeElement = document.getElementById('current-datetime');

    const tick = () => {
        const now = new Date();
        const options = {
            weekday: 'short',
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        };

        dateTimeElement.textContent = now.toLocaleString('en-US', options);
    };

    setInterval(tick, 1000);
    tick();
}

window.addEventListener('DOMContentLoaded', startLiveClock);

/*********************************** country **************************************/

async function availableCountries() {
    try {
        const response = await fetch('https://date.nager.at/api/v3/AvailableCountries');
        if (!response.ok) throw new Error('Failed to fetch countries');
        
        bigData = await response.json();
        bigData.sort((a, b) => a.name.localeCompare(b.name));

        globalCountry.innerHTML = '<option value="">Select Country</option>';
        bigData.forEach(country => {
            const option = document.createElement('option');
            option.value = country.countryCode;
            option.textContent = `${country.countryCode.toUpperCase()} - ${country.name}`;
            globalCountry.appendChild(option);
        });
        
        globalCountry.value = 'EG';
        getCities('EG');
    } catch (error) {
        console.error("Error loading countries:", error);
    }
}

globalCountry.addEventListener("change", (e) => {
    const countryCode = e.target.value;
    if (countryCode) {
        getCities(countryCode);
    } else {
        selectedDestination.innerHTML = '';
        citySelect.innerHTML = '<option value="">Select City</option>';
    }
});

async function getCities(countryCode) {
    try {
        const response = await fetch(`https://restcountries.com/v3.1/alpha/${countryCode}`);
        if (!response.ok) throw new Error('Country details not found');

        const data = await response.json();
        currentCountryData = data[0];

        const cities = currentCountryData.capital || [];
        citySelect.innerHTML = '';
        
        if (cities.length > 0) {
            cities.forEach(city => {
                const option = document.createElement('option');
                option.value = city;
                option.textContent = `${city} (Capital)`;
                citySelect.appendChild(option);
            });
        } else {
            const option = document.createElement('option');
            option.value = "Unknown";
            option.textContent = "No capital city";
            citySelect.appendChild(option);
        }

        displayCountry();
    } catch (error) {
        console.error("Error fetching cities:", error);
        selectedDestination.innerHTML = `<div class="error-message">Error loading country data</div>`;
    }
}

function displayCountry() {
    if (!currentCountryData) return;

    const countryInfo = bigData.find(c => c.countryCode === currentCountryData.cca2);

    selectedDestination.innerHTML = `
        <div class="selected-flag">
            <img id="selected-country-flag" src="${currentCountryData.flags.png}" alt="${currentCountryData.name.common}" width="50">
        </div>
        <div class="selected-info">
            <span class="selected-country-name">${countryInfo ? countryInfo.name : currentCountryData.name.common}</span>
            <span class="selected-city-name">• ${currentCountryData.capital ? currentCountryData.capital[0] : 'No Capital'}</span>
        </div>
        <button class="clear-selection-btn" id="clear-selection-btn" onclick="clearSelection()">
            <i class="fa-solid fa-xmark"></i>
        </button>
    `;
}

function clearSelection() {
    globalCountry.value = "";
    citySelect.innerHTML = '<option value="">Select City</option>';
    selectedDestination.innerHTML = "";
    currentCountryData = null;
}

globalSearchBtn.addEventListener("click", async () => {
    const countryCode = globalCountry.value;
    const city = citySelect.value;
    const year = globalYear.value;

    if (!countryCode) {
        Swal.fire({
            icon: 'warning',
            title: 'Incomplete Selection',
            text: 'Please select a country',
        });
        return;
    }

    const loader = document.getElementById("loading-overlay");
    loader.classList.remove("hidden");

    try {
        const holidayResponse = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${countryCode}`);
        const holidays = await holidayResponse.json();

        updateCountryDashboardUI();
        updateHolidaysUI(holidays, year);
        updateEventsUI();
        updateWeatherUI();
        updateLongWeekendsUI(countryCode);
        updateSunTimesUI();
        
        showToast(`Exploring ${currentCountryData.name.common} - ${year}`, 'success');
    } catch (error) {
        console.error("Error fetching data:", error);
        Swal.fire('Error', 'Failed to fetch some data. Please try again.', 'error');
    } finally {
        loader.classList.add("hidden");
    }
});

/*********************************** dashboard **************************************/

function updateCountryDashboardUI() {
    if (!currentCountryData) return;
    
    const country = currentCountryData;
    const infoContainer = document.getElementById("dashboard-country-info");
    
    infoContainer.innerHTML = `
        <div class="dashboard-country-header">
            <img src="${country.flags.svg}" alt="${country.name.common}" class="dashboard-country-flag">
            <div class="dashboard-country-title">
                <h3>${country.name.common}</h3>
                <p class="official-name">${country.name.official}</p>
                <span class="region"><i class="fa-solid fa-location-dot"></i> ${country.region} • ${country.subregion}</span>
            </div>
        </div>
        
        <div class="dashboard-local-time">
            <div class="local-time-display">
                <i class="fa-solid fa-clock"></i>
                <span class="local-time-value" id="country-local-time">${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}</span>
                <span class="local-time-zone">${country.timezones ? country.timezones[0] : "UTC"}</span>
            </div>
        </div>
        
        <div class="dashboard-country-grid">
            <div class="dashboard-country-detail">
                <i class="fa-solid fa-building-columns"></i>
                <span class="label">Capital</span>
                <span class="value">${country.capital ? country.capital[0] : 'N/A'}</span>
            </div>
            <div class="dashboard-country-detail">
                <i class="fa-solid fa-users"></i>
                <span class="label">Population</span>
                <span class="value">${country.population ? country.population.toLocaleString() : 'N/A'}</span>
            </div>
            <div class="dashboard-country-detail">
                <i class="fa-solid fa-ruler-combined"></i>
                <span class="label">Area</span>
                <span class="value">${country.area ? country.area.toLocaleString() : 'N/A'} km<sup>2</sup></span>
            </div>
            <div class="dashboard-country-detail">
                <i class="fa-solid fa-globe"></i>
                <span class="label">Continent</span>
                <span class="value">${country.continents ? country.continents[0] : 'N/A'}</span>
            </div>
            <div class="dashboard-country-detail">
                <i class="fa-solid fa-phone"></i>
                <span class="label">Calling Code</span>
                <span class="value">${country.idd ? `${country.idd.root}${country.idd.suffixes ? country.idd.suffixes[0] : ''}` : 'N/A'}</span>
            </div>
            <div class="dashboard-country-detail">
                <i class="fa-solid fa-car"></i>
                <span class="label">Driving Side</span>
                <span class="value">${country.car ? country.car.side : 'N/A'}</span>
            </div>
            <div class="dashboard-country-detail">
                <i class="fa-solid fa-calendar-week"></i>
                <span class="label">Week Starts</span>
                <span class="value">${country.startOfWeek || 'N/A'}</span>
            </div>
        </div>
        
        <div class="dashboard-country-extras">
            <div class="dashboard-country-extra">
                <h4><i class="fa-solid fa-coins"></i> Currency</h4>
                <div class="extra-tags">
                    ${country.currencies ? Object.values(country.currencies).map(c => `<span class="extra-tag">${c.name} (${c.symbol || ''})</span>`).join(' ') : '<span class="extra-tag">N/A</span>'}
                </div>
            </div>
            <div class="dashboard-country-extra">
                <h4><i class="fa-solid fa-language"></i> Languages</h4>
                <div class="extra-tags">
                    ${country.languages ? Object.values(country.languages).map(l => `<span class="extra-tag">${l}</span>`).join(' ') : '<span class="extra-tag">N/A</span>'}
                </div>
            </div>
            <div class="dashboard-country-extra">
                <h4><i class="fa-solid fa-map-location-dot"></i> Neighbors</h4>
                <div class="extra-tags">
                    ${country.borders && country.borders.length > 0 
                        ? country.borders.map(b => `
                            <span class="extra-tag clickable-border" onclick="exploreByBorder('${b}')">
                                ${b}
                            </span>`).join(' ') 
                        : '<span class="extra-tag">No Land Borders</span>'}
                </div>
            </div>
            <div class="dashboard-country-actions">
                <a href="${country.maps ? country.maps.googleMaps : '#'}" rel="noopener" target="_blank" class="btn-map-link">
                    <i class="fa-solid fa-map"></i> View on Google Maps
                </a>
            </div>
        </div>
    `;
}

/*********************************** holidays **************************************/

function updateHolidaysUI(holidays, year) {
    const holidaysContent = document.getElementById("holidays-content");
    const badge = document.getElementById("holidays-selection");

    badge.innerHTML = `
        <div class="current-selection-badge">
            <img src="${currentCountryData.flags.png}" alt="${currentCountryData.name.common}" class="selection-flag">
            <span>${currentCountryData.name.common}</span>
            <span class="selection-year">${year}</span>
        </div>`;

    if (!holidays || holidays.length === 0) {
        holidaysContent.innerHTML = `<div class="empty-state"><p>No holidays found for this year.</p></div>`;
        return;
    }
    
    holidaysContent.innerHTML = holidays.map(holiday => {
        const holidayDate = new Date(holiday.date);
        const dayName = holidayDate.toLocaleDateString('en-US', { weekday: 'short' });
        const isFavorite = isFavoriteItem('holidays', holiday.date);
        
        return `
            <div class="holiday-card" data-id="${holiday.date}" data-holiday-id="${holiday.date}">
                <div class="holiday-card-header">
                    <div class="holiday-date-box">
                        <span class="day">${holidayDate.getDate()}</span>
                        <span class="month">${holidayDate.toLocaleString('default', { month: 'short' })}</span>
                        <span class="weekday">${dayName}</span>
                    </div>
                    <button class="holiday-action-btn">
                        <i class="fa-heart ${isFavorite ? 'fas favorited' : 'far'}"></i>
                    </button>
                </div>
                <h3>${holiday.localName}</h3>
                <p class="holiday-name">${holiday.name}</p>
                <div class="holiday-card-footer">
                    <span class="holiday-day-badge"><i class="fa-regular fa-calendar"></i> ${dayName}</span>
                    <span class="holiday-type-badge">${holiday.types ? holiday.types[0] : 'Public'}</span>
                </div>
            </div>
        `;
    }).join('');
    
    refreshFavoriteButtons();
}

/*********************************** events **************************************/

async function updateEventsUI() {
    if (!currentCountryData) return;

    const eventsContainer = document.getElementById("events-continar");
    const API_KEY = 'VwECw2OiAzxVzIqnwmKJUG41FbeXJk1y'; 
    const countryCode = currentCountryData.cca2;
    const cityName = currentCountryData.capital ? currentCountryData.capital[0] : "";
    
    document.querySelector("#events-view .view-header-content p").textContent = `Discover concerts, sports, theatre and more in ${cityName}`;
    document.getElementById("events-selection").innerHTML = `
        <img src="${currentCountryData.flags.svg}" alt="${currentCountryData.name.common}" class="selection-flag">
        <span>${currentCountryData.name.common}</span>
        <span class="selection-city">${cityName}</span>
    `;

    if (eventsContainer) {
        eventsContainer.innerHTML = '<div class="loading-state"><i class="fa-solid fa-spinner fa-spin"></i> Searching events...</div>';
    }

    async function fetchEvents(queryParam) {
        const url = `https://app.ticketmaster.com/discovery/v2/events.json?apikey=${API_KEY}&${queryParam}&size=6&sort=date,asc`;
        const res = await fetch(url);
        return await res.json();
    }

    try {
        let data = await fetchEvents(`countryCode=${countryCode}&city=${encodeURIComponent(cityName)}`);

        if (!data._embedded || !data._embedded.events) {
            console.log("No city events, searching entire country...");
            data = await fetchEvents(`countryCode=${countryCode}`);
        }

        const eventsGrid = document.getElementById("events-content");
        if (!eventsGrid) return;

        if (data._embedded && data._embedded.events) {
            const events = data._embedded.events;
            eventsGrid.innerHTML = events.map(event => {
                const eventImage = event.images.find(img => img.ratio === "16_9")?.url || event.images[0]?.url || '';
                const eventCategory = event.classifications?.[0]?.segment?.name || 'General';
                const venueName = event._embedded?.venues?.[0]?.name || 'Venue TBD';
                const eventDate = new Date(event.dates.start.localDate).toLocaleDateString('en-US', {
                    month: 'short', day: 'numeric', year: 'numeric'
                });
                const eventId = event.id || event.name;
                const isFavorite = isFavoriteItem('events', eventId);

                return `
                <div class="event-card animate-fadeIn" data-id="${eventId}" data-event-id="${eventId}">
                    <div class="event-card-image">
                        <img src="${eventImage}" alt="${event.name}" onerror="this.src='https://via.placeholder.com/300x200?text=Event+Image'">
                        <span class="event-card-category">${eventCategory}</span>
                        <button class="event-card-save">
                            <i class="fa-heart ${isFavorite ? 'fas favorited' : 'far'}"></i>
                        </button>
                    </div>
                    <div class="event-card-body">
                        <h3>${event.name}</h3>
                        <div class="event-card-info">
                            <div><i class="fa-regular fa-calendar"></i> ${eventDate}</div>
                            <div><i class="fa-solid fa-location-dot"></i> ${venueName}</div>
                        </div>
                        <div class="event-card-footer">
                            <button class="btn-event">
                                <i class="fa-heart ${isFavorite ? 'fas favorited' : 'far'}"></i> Save
                            </button>
                            <a href="${event.url || '#'}" target="_blank" class="btn-buy-ticket">Tickets</a>
                        </div>
                    </div>
                </div>`;
            }).join('');
        } else {
            eventsGrid.innerHTML = `<div class="empty-state"><p>Sorry, no events found in ${currentCountryData.name.common} at this time.</p></div>`;
        }
    } catch (error) {
        console.error("Ticketmaster Error:", error);
        const eventsGrid = document.getElementById("events-content");
        if (eventsGrid) {
            eventsGrid.innerHTML = `<div class="empty-state"><p>Error loading events. Please try again later.</p></div>`;
        }
    }
    
    refreshFavoriteButtons();
}

/*********************************** weather **************************************/

async function updateWeatherUI() {
    if (!currentCountryData || !currentCountryData.latlng) return;

    const [lat, lng] = currentCountryData.latlng;
    const cityName = citySelect.value || (currentCountryData.capital ? currentCountryData.capital[0] : currentCountryData.name.common);
    const countryName = currentCountryData.name.common;
    const flagUrl = currentCountryData.flags.png;

    try {
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max&timezone=auto`);
        const data = await response.json();

        document.querySelector("#weather-view .view-header-content p").textContent = `Check 7-day weather forecasts for ${cityName}`;
        document.getElementById("country-info").innerHTML = `
            <img src="${flagUrl}" alt="${countryName}" class="selection-flag">
            <span>${countryName}</span>
            <span class="selection-city">${cityName}</span>
        `;

        const current = data.current;
        const weatherStatus = getWeatherStatus(current.weather_code);
        
        document.querySelector(".weather-location span").textContent = cityName;
        document.querySelector(".weather-time").textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
        document.querySelector(".weather-hero-icon").innerHTML = `<i class="fa-solid ${weatherStatus.icon}"></i>`;
        document.querySelector(".temp-value").textContent = Math.round(current.temperature_2m);
        document.querySelector(".weather-condition").textContent = weatherStatus.text;
        document.querySelector(".weather-feels").textContent = `Feels like ${Math.round(current.apparent_temperature)}°C`;
        document.querySelector(".high").innerHTML = `<i class="fa-solid fa-arrow-up"></i> ${Math.round(data.daily.temperature_2m_max[0])}°`;
        document.querySelector(".low").innerHTML = `<i class="fa-solid fa-arrow-down"></i> ${Math.round(data.daily.temperature_2m_min[0])}°`;

        const detailValues = document.querySelectorAll(".detail-value");
        detailValues[0].textContent = `${current.relative_humidity_2m}%`;
        detailValues[1].textContent = `${current.wind_speed_10m} km/h`;
        detailValues[2].textContent = Math.round(data.daily.uv_index_max[0]);
        detailValues[3].textContent = `${data.daily.precipitation_probability_max[0]}%`;

        const hourlyScroll = document.querySelector(".hourly-scroll");
        hourlyScroll.innerHTML = "";
        for (let i = 0; i < 8; i++) {
            const time = new Date(data.hourly.time[i]).toLocaleTimeString([], { hour: 'numeric' });
            const temp = Math.round(data.hourly.temperature_2m[i]);
            const status = getWeatherStatus(data.hourly.weather_code[i]);
            
            hourlyScroll.innerHTML += `
                <div class="hourly-item ${i === 0 ? 'now' : ''}">
                    <span class="hourly-time">${i === 0 ? 'Now' : time}</span>
                    <div class="hourly-icon"><i class="fa-solid ${status.icon}"></i></div>
                    <span class="hourly-temp">${temp}°</span>
                </div>`;
        }

        const forecastList = document.querySelector(".forecast-list");
        forecastList.innerHTML = "";
        data.daily.time.forEach((date, i) => {
            const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'short' });
            const dayNum = new Date(date).toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
            const status = getWeatherStatus(data.daily.weather_code[i]);
            const precip = data.daily.precipitation_probability_max[i];

            forecastList.innerHTML += `
                <div class="forecast-day ${i === 0 ? 'today' : ''}">
                    <div class="forecast-day-name">
                        <span class="day-label">${i === 0 ? 'Today' : dayName}</span>
                        <span class="day-date">${dayNum}</span>
                    </div>
                    <div class="forecast-icon"><i class="fa-solid ${status.icon}"></i></div>
                    <div class="forecast-temps">
                        <span class="temp-max">${Math.round(data.daily.temperature_2m_max[i])}°</span>
                        <span class="temp-min">${Math.round(data.daily.temperature_2m_min[i])}°</span>
                    </div>
                    <div class="forecast-precip">
                        ${precip > 0 ? `<i class="fa-solid fa-droplet"></i><span>${precip}%</span>` : ''}
                    </div>
                </div>`;
        });

    } catch (error) {
        console.error("Error updating weather UI:", error);
    }
}

function getWeatherStatus(code) {
    const mapping = {
        0: { text: "Clear Sky", icon: "fa-sun" },
        1: { text: "Mainly Clear", icon: "fa-cloud-sun" },
        2: { text: "Partly Cloudy", icon: "fa-cloud-sun" },
        3: { text: "Overcast", icon: "fa-cloud" },
        45: { text: "Foggy", icon: "fa-smog" },
        51: { text: "Drizzle", icon: "fa-cloud-rain" },
        61: { text: "Rainy", icon: "fa-cloud-showers-heavy" },
        95: { text: "Thunderstorm", icon: "fa-cloud-bolt" }
    };
    return mapping[code] || { text: "Cloudy", icon: "fa-cloud" };
}

/*********************************** long weekend **************************************/

async function updateLongWeekendsUI(countryCode) {
    const lwContent = document.getElementById("lw-content");
    
    document.getElementById("weekend-info").innerHTML = `
        <img src="${currentCountryData.flags.png}" alt="${currentCountryData.name.common}" class="selection-flag">
        <span>${currentCountryData.name.common}</span>
        <span class="selection-year">${globalYear.value}</span>
    `;

    if (!lwContent) return;
    
    lwContent.innerHTML = `<div class="loading">Calculating best travel dates...</div>`;

    try {
        const response = await fetch(`https://date.nager.at/api/v3/PublicHolidays/2026/${countryCode}`);
        if (!response.ok) throw new Error("Holidays not found");
        const holidays = await response.json();
        
        lwContent.innerHTML = "";

        holidays.forEach((holiday, index) => {
            const holidayDate = new Date(holiday.date);
            const dayNum = holidayDate.getDay();

            if ([0, 1, 5, 6].includes(dayNum)) {
                const lwId = `lw-${holiday.date}`;
                const isFavorite = isFavoriteItem('longWeekends', lwId);
                
                let daysHtml = "";
                for (let i = -1; i <= 2; i++) {
                    const d = new Date(holidayDate);
                    d.setDate(d.getDate() + i);
                    const isWeekend = [0, 6].includes(d.getDay());
                    const isHoliday = d.getTime() === holidayDate.getTime();
                    
                    daysHtml += `
                        <div class="lw-day ${isWeekend ? 'weekend' : ''} ${isHoliday ? 'holiday-highlight' : ''}">
                            <span class="name">${d.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                            <span class="num">${d.getDate()}</span>
                        </div>`;
                }

                lwContent.innerHTML += `
                <div class="lw-card" data-id="${lwId}" data-lw-id="${lwId}">
                    <div class="lw-card-header">
                        <span class="lw-badge"><i class="fa-solid fa-calendar-days"></i> 4 Days Trip</span>
                        <button class="holiday-action-btn">
                            <i class="fa-heart ${isFavorite ? 'fas favorited' : 'far'}"></i>
                        </button>
                    </div>
                    <h3>${holiday.localName}</h3>
                    <div class="lw-dates">
                        <i class="fa-regular fa-calendar"></i> 
                        ${holidayDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                    </div>
                    <div class="lw-info-box success">
                        <i class="fa-solid fa-check-circle"></i> No extra days off needed!
                    </div>
                    <div class="lw-days-visual">
                        ${daysHtml}
                    </div>
                </div>`;
            }
        });

        if (lwContent.innerHTML === "") {
            lwContent.innerHTML = `<div class="empty-state"><p>No perfect long weekends found.</p></div>`;
        }
        
        refreshFavoriteButtons();

    } catch (error) {
        console.error("Error:", error);
        lwContent.innerHTML = `<div class="empty-state"><p>Failed to load weekends.</p></div>`;
    }
}

/*********************************** sun times **************************************/

async function updateSunTimesUI() {
    if (!currentCountryData || !currentCountryData.latlng) return;

    const [lat, lng] = currentCountryData.latlng;
    const cityName = currentCountryData.capital ? currentCountryData.capital[0] : currentCountryData.name.common;
    const countryName = currentCountryData.name.common;
    const flagUrl = currentCountryData.flags.svg || currentCountryData.flags.png;

    try {
        const response = await fetch(`https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lng}&formatted=0`);
        const data = await response.json();

        if (data.status === "OK") {
            const res = data.results;

            document.getElementById("current-selection-badge").innerHTML = `
                <img src="${flagUrl}" alt="${countryName}" class="selection-flag">
                <span>${countryName}</span>
                <span class="selection-year">${cityName}</span>
            `;
            
            document.querySelector(".sun-location h2").innerHTML = `<i class="fa-solid fa-location-dot"></i> ${cityName}`;

            const now = new Date();
            document.querySelector(".sun-date-display .date").innerText = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
            document.querySelector(".sun-date-display .day").innerText = now.toLocaleDateString('en-US', { weekday: 'long' });

            const formatTime = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

            const cards = document.querySelectorAll(".sun-time-card .time");
            if (cards[0]) cards[0].innerText = formatTime(res.civil_twilight_begin);
            if (cards[1]) cards[1].innerText = formatTime(res.sunrise);
            if (cards[2]) cards[2].innerText = formatTime(res.solar_noon);
            if (cards[3]) cards[3].innerText = formatTime(res.sunset);
            if (cards[4]) cards[4].innerText = formatTime(res.civil_twilight_end);
            
            const hours = Math.floor(res.day_length / 3600);
            const minutes = Math.floor((res.day_length % 3600) / 60);
            const dayLengthStr = `${hours}h ${minutes}m`;
            if (cards[5]) cards[5].innerText = dayLengthStr;

            const dayPercent = ((res.day_length / 86400) * 100).toFixed(1);
            const nightSeconds = 86400 - res.day_length;
            const nightHours = Math.floor(nightSeconds / 3600);
            const nightMinutes = Math.floor((nightSeconds % 3600) / 60);

            if (document.querySelector(".day-progress-fill")) {
                document.querySelector(".day-progress-fill").style.width = `${dayPercent}%`;
            }
            
            const statsValues = document.querySelectorAll(".day-stat .value");
            if (statsValues[0]) statsValues[0].innerText = dayLengthStr;
            if (statsValues[1]) statsValues[1].innerText = `${dayPercent}%`;
            if (statsValues[2]) statsValues[2].innerText = `${nightHours}h ${nightMinutes}m`;
        }
    } catch (error) {
        console.error("Sun Times Update Error:", error);
    }
}

/*********************************** border countries **************************************/

async function exploreByBorder(borderCode) {
    try {
        const response = await fetch(`https://restcountries.com/v3.1/alpha/${borderCode}`);
        const data = await response.json();
        
        if (data && data[0]) {
            currentCountryData = data[0];
            
            globalCountry.value = borderCode;
            getCities(borderCode);
            
            updateCountryDashboardUI();
            updateWeatherUI();
            updateSunTimesUI();
            updateEventsUI();
            
            const year = globalYear.value;
            const holidayResponse = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${borderCode}`);
            const holidays = await holidayResponse.json();
            updateHolidaysUI(holidays, year);
            updateLongWeekendsUI(borderCode);
            
            showToast(`Now exploring ${currentCountryData.name.common}`, 'success');
        }
    } catch (error) {
        console.error("Border Error:", error);
        showToast('Error loading border country', 'error');
    }
}

window.exploreByBorder = exploreByBorder;

/*********************************** currency **************************************/

async function fetchRates(baseCurrency) {
    try {
        const res = await fetch(`https://api.exchangerate-api.com/v4/latest/${baseCurrency}`);
        const data = await res.json();
        return data;
    } catch (error) {
        console.error("Error fetching exchange rates:", error);
        return null;
    }
}

async function convertCurrency() {
    const amount = Number(amountInput.value);
    if (!amount || amount <= 0) {
        showToast('Please enter a valid amount', 'warning');
        return;
    }

    const from = fromSelect.value;
    const to = toSelect.value;

    if (from === to) {
        resultFromAmount.textContent = amount.toFixed(2);
        resultFromCode.textContent = from;
        resultToAmount.textContent = amount.toFixed(2);
        resultToCode.textContent = to;
        rateInfo.textContent = `1 ${from} = 1.0000 ${to}`;
        lastUpdated.textContent = "Same currency selected";
        return;
    }

    const data = await fetchRates(from);
    if (!data) {
        showToast('Error fetching exchange rates', 'error');
        return;
    }

    const rate = data.rates[to];
    const converted = amount * rate;

    resultFromAmount.textContent = amount.toFixed(2);
    resultFromCode.textContent = from;
    resultToAmount.textContent = converted.toFixed(2);
    resultToCode.textContent = to;
    rateInfo.textContent = `1 ${from} = ${rate.toFixed(4)} ${to}`;
    lastUpdated.textContent = "Last updated: " + new Date(data.time_last_updated * 1000).toDateString();

    popularCards.forEach(card => {
        const code = card.querySelector(".code").textContent;
        if (data.rates[code]) {
            card.querySelector(".rate").textContent = (amount * data.rates[code]).toFixed(4);
        }
    });
    
    showToast(`Converted ${from} to ${to}`, 'success');
}

convertBtn.addEventListener("click", convertCurrency);
amountInput.addEventListener("input", convertCurrency);
fromSelect.addEventListener("change", convertCurrency);
toSelect.addEventListener("change", convertCurrency);

swapBtn.addEventListener("click", () => {
    const temp = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = temp;
    convertCurrency();
});

/*********************************** my plans **************************************/

let myPlans = {
    holidays: JSON.parse(localStorage.getItem('favHolidays')) || [],
    events: JSON.parse(localStorage.getItem('favEvents')) || [],
    longWeekends: JSON.parse(localStorage.getItem('favLongWeekends')) || []
};

function updatePlansCount() {
    const total = myPlans.holidays.length + myPlans.events.length + myPlans.longWeekends.length;
    const plansCount = document.getElementById('plans-count');
    
    if (plansCount) {
        if (total > 0) {
            plansCount.textContent = total;
            plansCount.classList.remove('hidden');
        } else {
            plansCount.classList.add('hidden');
        }
    }
    
    const allCount = document.getElementById('filter-all-count');
    const holidayCount = document.getElementById('filter-holiday-count');
    const eventCount = document.getElementById('filter-event-count');
    const lwCount = document.getElementById('filter-lw-count');
    
    if (allCount) allCount.textContent = total;
    if (holidayCount) holidayCount.textContent = myPlans.holidays.length;
    if (eventCount) eventCount.textContent = myPlans.events.length;
    if (lwCount) lwCount.textContent = myPlans.longWeekends.length;
}

function saveFavorites() {
    localStorage.setItem('favHolidays', JSON.stringify(myPlans.holidays));
    localStorage.setItem('favEvents', JSON.stringify(myPlans.events));
    localStorage.setItem('favLongWeekends', JSON.stringify(myPlans.longWeekends));
    updatePlansCount();
}

function isFavoriteItem(type, id) {
    return myPlans[type].some(item => item.id === id);
}

function toggleFavorite(type, id, itemData) {
    let array = myPlans[type];
    const index = array.findIndex(item => item.id === id);
    
    let added = false;
    if (index === -1) {
        // إضافة
        array.push({ 
            id, 
            ...itemData, 
            type: type,
            dateAdded: new Date().toISOString(),
            country: currentCountryData ? currentCountryData.name.common : 'Unknown'
        });
        added = true;
    } else {
        // حذف
        array.splice(index, 1);
    }
    
    saveFavorites();
    return added;
}

function updateUIHearts() {
    document.querySelectorAll('.holiday-card').forEach(card => {
        const heart = card.querySelector('.fa-heart');
        if (heart) {
            const holidayId = card.dataset.id || card.dataset.holidayId;
            if (holidayId && isFavoriteItem('holidays', holidayId)) {
                heart.classList.add('fas', 'favorited');
                heart.classList.remove('far');
            } else {
                heart.classList.add('far');
                heart.classList.remove('fas', 'favorited');
            }
        }
    });
    
    document.querySelectorAll('.event-card').forEach(card => {
        const hearts = card.querySelectorAll('.fa-heart');
        const eventId = card.dataset.id || card.dataset.eventId;
        if (eventId) {
            const isFav = isFavoriteItem('events', eventId);
            hearts.forEach(heart => {
                if (isFav) {
                    heart.classList.add('fas', 'favorited');
                    heart.classList.remove('far');
                } else {
                    heart.classList.add('far');
                    heart.classList.remove('fas', 'favorited');
                }
            });
        }
    });
    
    document.querySelectorAll('.lw-card').forEach(card => {
        const heart = card.querySelector('.fa-heart');
        if (heart) {
            const lwId = card.dataset.id || card.dataset.lwId;
            if (lwId && isFavoriteItem('longWeekends', lwId)) {
                heart.classList.add('fas', 'favorited');
                heart.classList.remove('far');
            } else {
                heart.classList.add('far');
                heart.classList.remove('fas', 'favorited');
            }
        }
    });
}

function setupFavoriteButtons() {
    document.querySelectorAll('.holiday-card .holiday-action-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const card = btn.closest('.holiday-card');
            if (!card) return;
            
            const heart = btn.querySelector('.fa-heart');
            const holidayId = card.dataset.id || card.dataset.holidayId;
            const holidayName = card.querySelector('h3')?.textContent || 'Holiday';
            
            if (holidayId) {
                const added = toggleFavorite('holidays', holidayId, {
                    name: holidayName,
                    date: card.querySelector('.holiday-date-box .month')?.textContent + ' ' + 
                          card.querySelector('.holiday-date-box .day')?.textContent,
                    type: 'holiday'
                });
                
                updateUIHearts();
                renderMyPlans(document.querySelector('.plan-filter.active')?.dataset.filter || 'all');
                
                showToast(
                    added ? `Added "${holidayName}" to My Plans` : `Removed "${holidayName}" from My Plans`, 
                    added ? 'success' : 'info'
                );
            }
        });
    });
    
    document.querySelectorAll('.event-card .event-card-save, .event-card .btn-event').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            
            const card = btn.closest('.event-card');
            if (!card) return;
            
            const eventId = card.dataset.id || card.dataset.eventId;
            const eventName = card.querySelector('h3')?.textContent || 'Event';
            
            if (eventId) {
                const added = toggleFavorite('events', eventId, {
                    name: eventName,
                    date: card.querySelector('.event-card-info div:first-child')?.textContent || '',
                    venue: card.querySelector('.event-card-info div:last-child')?.textContent || '',
                    type: 'event'
                });
                
                updateUIHearts();
                renderMyPlans(document.querySelector('.plan-filter.active')?.dataset.filter || 'all');
                
                showToast(
                    added ? `Added "${eventName}" to My Plans` : `Removed "${eventName}" from My Plans`, 
                    added ? 'success' : 'info'
                );
            }
        });
    });
    
    document.querySelectorAll('.lw-card .holiday-action-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const card = btn.closest('.lw-card');
            if (!card) return;
            
            const lwId = card.dataset.id || card.dataset.lwId;
            const lwName = card.querySelector('h3')?.textContent || 'Long Weekend';
            
            if (lwId) {
                const added = toggleFavorite('longWeekends', lwId, {
                    name: lwName,
                    date: card.querySelector('.lw-dates')?.textContent || '',
                    type: 'longWeekend'
                });
                
                updateUIHearts();
                renderMyPlans(document.querySelector('.plan-filter.active')?.dataset.filter || 'all');
                
                showToast(
                    added ? `Added "${lwName}" to My Plans` : `Removed "${lwName}" from My Plans`, 
                    added ? 'success' : 'info'
                );
            }
        });
    });
}

function refreshFavoriteButtons() {
    setTimeout(() => {
        updateUIHearts();
        setupFavoriteButtons();
    }, 100);
}

function renderMyPlans(filter = 'all') {
    const plansContent = document.getElementById('plans-content');
    if (!plansContent) return;
    
    let items = [];
    
    if (filter === 'all' || filter === 'holiday') {
        items = [...items, ...myPlans.holidays.map(item => ({...item, displayType: 'holiday'}))];
    }
    if (filter === 'all' || filter === 'event') {
        items = [...items, ...myPlans.events.map(item => ({...item, displayType: 'event'}))];
    }
    if (filter === 'all' || filter === 'longweekend') {
        items = [...items, ...myPlans.longWeekends.map(item => ({...item, displayType: 'longweekend'}))];
    }
    
    if (items.length === 0) {
        plansContent.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fa-solid fa-heart-crack"></i></div>
                <h3>No Saved Plans Yet</h3>
                <p>Start exploring and save holidays, events, or long weekends you like!</p>
                <button class="btn-primary" id="start-exploring-btn">
                    <i class="fa-solid fa-compass"></i> Start Exploring
                </button>
            </div>
        `;
        
        // إضافة حدث للزر
        document.getElementById('start-exploring-btn')?.addEventListener('click', () => {
            document.querySelector('[data-view="holidays"]').click();
        });
        
        return;
    }
    
    // عرض العناصر
    plansContent.innerHTML = items.map(item => {
        const typeClass = item.displayType === 'holiday' ? 'holiday' : 
                         item.displayType === 'event' ? 'event' : 'lw';
        
        return `
            <div class="plan-item ${typeClass}" data-id="${item.id}" data-type="${item.type}">
                <div class="plan-item-header">
                    <div class="plan-item-type">
                        <i class="fa-solid ${
                            item.type === 'holiday' ? 'fa-calendar-check' :
                            item.type === 'event' ? 'fa-ticket' : 'fa-umbrella-beach'
                        }"></i>
                        <span>${item.type === 'holiday' ? 'Holiday' : 
                                item.type === 'event' ? 'Event' : 'Long Weekend'}</span>
                    </div>
                    <button class="plan-remove-btn" data-id="${item.id}" data-type="${item.type}">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
                <h3>${item.name}</h3>
                <div class="plan-item-details">
                    <div><i class="fa-solid fa-calendar"></i> ${item.date || 'Date not available'}</div>
                    ${item.country ? `<div><i class="fa-solid fa-flag"></i> ${item.country}</div>` : ''}
                    ${item.venue ? `<div><i class="fa-solid fa-location-dot"></i> ${item.venue}</div>` : ''}
                </div>
                <div class="plan-item-footer">
                    <span class="plan-date-added">
                        <i class="fa-solid fa-clock"></i> Added ${new Date(item.dateAdded).toLocaleDateString()}
                    </span>
                </div>
            </div>
        `;
    }).join('');
    
    document.querySelectorAll('.plan-remove-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.id;
            const type = btn.dataset.type;
            
            if (type === 'holiday') {
                toggleFavorite('holidays', id, {});
            } else if (type === 'event') {
                toggleFavorite('events', id, {});
            } else if (type === 'longWeekend') {
                toggleFavorite('longWeekends', id, {});
            }
            
            renderMyPlans(filter);
            updateUIHearts();
            
            showToast('Removed from My Plans', 'info');
        });
    });
}

document.getElementById('clear-all-plans-btn')?.addEventListener('click', () => {
    Swal.fire({
        title: 'Clear All Plans?',
        text: 'This will remove all your saved plans. This action cannot be undone.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, clear all',
        cancelButtonText: 'Cancel'
    }).then((result) => {
        if (result.isConfirmed) {
            myPlans = { holidays: [], events: [], longWeekends: [] };
            saveFavorites();
            renderMyPlans('all');
            updateUIHearts();
            showToast('All plans have been cleared', 'success');
        }
    });
});

document.querySelectorAll('.plan-filter').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.plan-filter').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderMyPlans(btn.dataset.filter);
    });
});

function showToast(message, type = 'info') {
    const toastContainer = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fa-solid ${
                type === 'success' ? 'fa-check-circle' :
                type === 'error' ? 'fa-exclamation-circle' :
                type === 'warning' ? 'fa-exclamation-triangle' : 'fa-info-circle'
            }"></i>
            <span>${message}</span>
        </div>
    `;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}

/*********************************** initlization **************************************/

document.addEventListener('DOMContentLoaded', () => {
    startLiveClock();
    
    availableCountries();
    
    updatePlansCount();
    
    renderMyPlans('all');
    
    refreshFavoriteButtons();
    
    document.querySelectorAll('.plan-filter').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.plan-filter').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderMyPlans(btn.dataset.filter);
        });
    });
    
    document.addEventListener('click', (e) => {
        if (e.target.id === 'start-exploring-btn' || e.target.closest('#start-exploring-btn')) {
            document.querySelector('[data-view="holidays"]').click();
        }
    });
    
    convertCurrency();
});