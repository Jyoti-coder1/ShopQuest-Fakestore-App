# ShopQuest — FakeStoreAPI Mini E-Commerce App

A lightweight e-commerce web app built using Vanilla JavaScript, Promises, and FakeStoreAPI — without using async/await or any front-end framework.
This project demonstrates API handling with promise chains, retries, caching, authentication, and a fully functional cart/checkout system.


---

# Features

## Product System

    Fetch products from FakeStoreAPI

    Pagination (default: 8 per page)

    Category filter

    Price & rating sorting

    Live search with:

        search history (last 5)

        stored in localStorage


    Product details modal (fetched dynamically)


## Cart System

    Add/remove items

    Quantity updates

    Auto-calculated totals

    Cart persisted in localStorage

    Cart drawer UI


## Authentication

    Login using FakeStoreAPI /auth/login

    Token saved in localStorage

    Show logged-in user

    Logout functionality

    Token required for checkout


## Checkout Flow

    Uses FakeStoreAPI /carts endpoint

    Submits all cart items

    Shows success message

    Clears cart on success


## Network Handling

    All API calls use:

        .then() / .catch()

        Promise.all

        Promise.race for API timeout (5 sec)

        Automatic retry for product fetch (1 retry)


    Offline support:

        Loads last cached product list

        Shows "cached data" indicator


## Developer Panel

    A built-in dev tools widget that logs the last 5 API requests, including:

        URL

        Method

        Status

        Duration

        Source: Network / Cache


Stored in localStorage.



# Project Structure

ShopQuest-Fakestore-App/
    │── index.html
    │── style.css
    │── app.js
    │── README.md


# Technologies Used

    Vanilla JavaScript (no frameworks)

    HTML5 + CSS3

    FakeStoreAPI

    Promises + .then/.catch

    LocalStorage for caching & state


# Installation & Setup

    Clone or download the project:

        git clone https://github.com/Jyoti-coder1/ShopQuest-Fakestore-App.git

    Open the project:

        Just open index.html directly in any browser.

        No npm, no server required.


# How to Use the App

    1. ## Browse products

        Use search, filters, sorting, and pagination.

    2. View product details

        Click any product → opens modal.

    3.Add to Cart

        Cart drawer stores items and updates totals.

    4. Login

        Use FakeStoreAPI sample credentials:

            username: mor_2314
            password: 83r5^_

        Token will be stored automatically.

    5. Checkout

        Sends a cart object to /carts.
        Clears cart after success.


## Offline Mode / Cache Logic

    If network fails:

        Products load from localStorage

        Dev panel logs "CACHE"
       
        UI shows "Cached Data" tag


# Promise Patterns Used (as required)

✔ .then() / .catch() everywhere
✔ Promise.all — category + product fetch
✔ Promise.race — API timeout mechanism
✔ Retry mechanism for product fetch
✔ No async/await used


# LocalStorage Keys Used

Key Purpose

shopquest_products Cached product list
shopquest_cart Cart items
shopquest_token Auth token
shopquest_searches Last 5 searches
shopquest_devlogs API request logs