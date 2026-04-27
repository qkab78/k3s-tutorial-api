/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import router from '@adonisjs/core/services/router'

const ComicsController = () => import('#controllers/comics_controller')

router.on('/').renderInertia('home').as('home')
router.get('/search', [ComicsController, 'search']).as('comics.search')
router.get('/works/:id', [ComicsController, 'show']).as('comics.show')

router.get('/api/works/suggest', [ComicsController, 'suggest']).as('api.suggest')
